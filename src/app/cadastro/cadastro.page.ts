import { Component, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth';
import { getFirestore, doc, setDoc } from '@angular/fire/firestore';
import { Keyboard } from '@capacitor/keyboard';
import { addIcons } from 'ionicons';
import {
  eyeOutline,
  eyeOffOutline,
  mailOutline,
  lockClosedOutline,
  personOutline
} from 'ionicons/icons';

import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonIcon
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-cadastro',
  templateUrl: 'cadastro.page.html',
  styleUrls: ['cadastro.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonIcon,
    FormsModule,
    NgIf,
    RouterLink
  ],
})
export class CadastroPage {

  @ViewChild(IonContent)
  content!: IonContent;

  email = '';
  nomeUsuario = '';
  senha = '';
  confirmarSenha = '';

  mostrarSenha = false;
  mostrarConfirmar = false;

  erroMsg = '';
  sucessoMsg = '';

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    addIcons({
      eyeOutline,
      eyeOffOutline,
      mailOutline,
      lockClosedOutline,
      personOutline
    });
  }

  ngOnInit() {
    Keyboard.addListener('keyboardWillHide', () => {
      this.content.scrollToTop(0);
      window.scrollTo(0, 0);
    });

    Keyboard.addListener('keyboardDidHide', () => {
      this.content.scrollToTop(0);
      window.scrollTo(0, 0);
    });
  }

  focarInput(input: IonInput) {
    setTimeout(() => {
      input.setFocus();
    }, 100);
  }

  // Fazer cadastro
  async fazerCadastro() {
    this.erroMsg = '';
    this.sucessoMsg = '';

    if (!this.email || !this.nomeUsuario || !this.senha || !this.confirmarSenha) {
      this.erroMsg = 'Preencha todos os campos!';
      return;
    }

    if (this.senha !== this.confirmarSenha) {
      this.erroMsg = 'As senhas não coincidem!';
      return;
    }

    if (this.senha.length < 6) {
      this.erroMsg = 'A senha deve ter no mínimo 6 caracteres!';
      return;
    }

    try {
      const resultado = await this.authService.cadastrar(this.email, this.senha);

      const db = getFirestore();

      await setDoc(doc(db, 'usuarios', resultado.user.uid), {
        nomeUsuario: this.nomeUsuario,
        email: this.email,
        colecoes: [],
        criadoEm: new Date()
      });

      this.sucessoMsg = 'Cadastro realizado com sucesso!';

      setTimeout(() => {
        this.router.navigate(['/home']);
      }, 2000);

    } catch (erro: any) {
      if (erro.code === 'auth/email-already-in-use') {
        this.erroMsg = 'Este e-mail já está cadastrado!';
      } else if (erro.code === 'auth/invalid-email') {
        this.erroMsg = 'E-mail inválido!';
      } else {
        this.erroMsg = 'Erro ao cadastrar. Tente novamente.';
      }
    }
  }
}