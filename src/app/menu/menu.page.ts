import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Auth, signOut } from '@angular/fire/auth';
import { IonContent } from '@ionic/angular/standalone';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.page.html',
  styleUrls: ['./menu.page.scss'],
  standalone: true,
  imports: [IonContent, FormsModule, CommonModule]
})
export class MenuPage implements OnInit {

  modalSair: boolean = false;
  confirmouSaida: boolean = false;

  modoEscuro: boolean = false;

  constructor(
    private router: Router,
    private auth: Auth
  ) {}

  ngOnInit() {
    const temaSalvo = localStorage.getItem('tema');
    this.modoEscuro = temaSalvo === 'dark';
    this.aplicarTema();
  }

  alternarTema() {
    this.modoEscuro = !this.modoEscuro;
    localStorage.setItem('tema', this.modoEscuro ? 'dark' : 'light');
    this.aplicarTema();
  }

  aplicarTema() {
    document.body.classList.toggle('dark', this.modoEscuro);
    document.documentElement.classList.toggle('dark', this.modoEscuro);

    document.body.classList.toggle('ion-palette-dark', this.modoEscuro);
    document.documentElement.classList.toggle('ion-palette-dark', this.modoEscuro);
  }

  voltarPagina() { this.router.navigate(['/inicio']); }
  abrirFavoritos() { this.router.navigate(['/favoritos']); }
  abrirLendoAgora() { this.router.navigate(['/lendo-agora']); }
  abrirConcluidos() { this.router.navigate(['/concluidos']); }

  abrirModalSair() { this.modalSair = true; }

  fecharModalSair() {
    this.modalSair = false;
    this.confirmouSaida = false;
  }

  async sairConta() {
    if (!this.confirmouSaida) return;
    try {
      await signOut(this.auth);
      this.router.navigate(['/home']);
    } catch (erro) {
      console.error('Erro ao sair:', erro);
    }
  }

  abrirTermos() {
    this.router.navigate(['/termos']);
  }

  abrirPrivacidade() {
    this.router.navigate(['/privacidade']);
  }

  abrirSobre() {
    this.router.navigate(['/sobre']);
  }
}