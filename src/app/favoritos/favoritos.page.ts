import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, collection, collectionData, doc, updateDoc, query, where } from '@angular/fire/firestore';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-favoritos',
  templateUrl: './favoritos.page.html',
  styleUrls: ['./favoritos.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule]
})
export class FavoritosPage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  favoritos: any[] = [];
  modalAberto = false;
  livroSelecionado: any = null;
  mostrarBotaoTopo = false;

  constructor(
    private router: Router,
    private auth: Auth,
    private firestore: Firestore,
    private toastService: ToastService
  ) {}

  ngOnInit() {
    onAuthStateChanged(this.auth, (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      const livrosRef = collection(this.firestore, 'livros');

      const q = query(
        livrosRef,
        where('usuarioId', '==', user.uid),
        where('favorito', '==', true)
      );

      collectionData(q, { idField: 'id' }).subscribe(data => {
        this.favoritos = data;
      });
    });
  }

  abrirLivro(livro: any) {
    this.router.navigate(['/leitor'], {
      queryParams: {
        livroId: livro.id
      }
    });
  }

  /* modal remover livro */
  abrirModal(livro: any) {
    this.livroSelecionado = livro;
    this.modalAberto = true;
  }

  fecharModal() {
    this.modalAberto = false;
  }

  async removerDaPagina() {

    if (!this.livroSelecionado) return;

    await updateDoc(
      doc(this.firestore, 'livros', this.livroSelecionado.id),
      {
        favorito: false
      }
    );

    this.toastService.favoritoRemovido(
      this.livroSelecionado.titulo
    );

    this.fecharModal();
  }

  async removerFavorito(livro: any) {

    await updateDoc(
      doc(this.firestore, 'livros', livro.id),
      {
        favorito: false
      }
    );

    this.toastService.favoritoRemovido(livro.titulo);

  }

  voltarPagina() {
    this.router.navigate(['/menu']);
  }

  aoRolarPagina(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.mostrarBotaoTopo = scrollTop > 300;
  }

  async irParaTopo() {
    await this.content.scrollToTop(500);
  }

}