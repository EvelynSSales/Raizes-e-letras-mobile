import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sobre',
  templateUrl: './sobre.page.html',
  styleUrls: ['./sobre.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule
  ]
})
export class SobrePage {

  @ViewChild(IonContent)
  content!: IonContent;

  mostrarBotaoTopo = false;

  constructor(
    private router: Router
  ) {}

  aoRolarPagina(event: any) {
    this.mostrarBotaoTopo = event.detail.scrollTop > 20;
  }

  voltarPagina() {
    this.router.navigate(['/menu']);
  }

  irParaTopo() {
    this.content.scrollToTop(500);
  }

}