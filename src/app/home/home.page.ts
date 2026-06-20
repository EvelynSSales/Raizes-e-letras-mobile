import { Component, ViewChild, OnInit, NgZone } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../services/auth';

import { addIcons } from 'ionicons';
import {
  eyeOutline,
  eyeOffOutline,
  mailOutline,
  lockClosedOutline,
  logoGoogle
} from 'ionicons/icons';

import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonIcon
} from '@ionic/angular/standalone';

import { Keyboard } from '@capacitor/keyboard';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonIcon
  ],
})
export class HomePage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  email = '';
  senha = '';
  mostrarSenha = false;
  erroMsg = '';

  tecladoAtivo = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private ngZone: NgZone
  ) {
    addIcons({
      mailOutline,
      lockClosedOutline,
      logoGoogle,
      eyeOutline,
      eyeOffOutline
    });
  }

  ngOnInit() {
    Keyboard.addListener('keyboardWillShow', () => {
      this.ngZone.run(() => {
        this.tecladoAtivo = true;
      });
    });

    Keyboard.addListener('keyboardWillHide', () => {
      this.ngZone.run(() => {
        this.tecladoAtivo = false;
      });

      setTimeout(() => {
        if (this.content) {
          this.content.scrollToTop(0);
        }

        window.scrollTo(0, 0);
      }, 50);
    });
  }

  aoFocarCampo() {
    this.tecladoAtivo = true;
  }

  async loginComGoogle() {
    this.erroMsg = '';

    try {
      await this.authService.loginComGoogle();
      this.router.navigate(['/inicio']);
    } catch (erro: any) {
      console.error('Erro no login com Google:', erro);

      this.erroMsg =
        erro?.message ||
        erro?.code ||
        'Erro ao conectar com o Google.';
    }
  }

  async fazerLogin() {
    this.erroMsg = '';

    if (!this.email || !this.senha) {
      this.erroMsg = 'Preencha todos os campos!';
      return;
    }

    try {
      await this.authService.login(this.email, this.senha);
      this.router.navigate(['/inicio']);
    } catch (erro: any) {
      if (erro.code === 'auth/user-not-found') {
        this.erroMsg = 'Usuário não encontrado!';
      } else if (erro.code === 'auth/wrong-password') {
        this.erroMsg = 'Senha incorreta!';
      } else if (erro.code === 'auth/invalid-email') {
        this.erroMsg = 'E-mail inválido!';
      } else {
        this.erroMsg = 'Erro ao fazer login. Tente novamente.';
      }
    }
  }
}