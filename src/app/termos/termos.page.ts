import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';

@Component({
  selector: 'app-termos',
  templateUrl: './termos.page.html',
  styleUrls: ['./termos.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule
  ]
})
export class TermosPage {

  @ViewChild(IonContent)
  content!: IonContent;

  mostrarBotaoTopo = false;

  constructor(
    private router: Router
  ) {}

  aoRolarPagina(event: any) {
    this.mostrarBotaoTopo = event.detail.scrollTop > 300;
  }

  voltarPagina() {
    this.router.navigate(['/menu']);
  }

  irParaTopo() {
    this.content.scrollToTop(500);
  }

}