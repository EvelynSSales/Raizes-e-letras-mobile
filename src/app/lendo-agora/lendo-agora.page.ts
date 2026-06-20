import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import {Firestore, doc, collection, collectionData, query, where, updateDoc } from '@angular/fire/firestore';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-lendo-agora',
  templateUrl: './lendo-agora.page.html',
  styleUrls: ['./lendo-agora.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule]
})
export class LendoAgoraPage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  usuarioId: string = '';
  livros: any[] = [];
  modalAberto = false;
  livroSelecionado: any = null;

  mostrarBotaoTopo = false;

  constructor(
    private router: Router,
    private auth: Auth,
    private firestore: Firestore,
    private toastService: ToastService
  ) {}

  abrirModal(livro: any) {
    this.livroSelecionado = livro;
    this.modalAberto = true;
  }

  fecharModal() {
    this.modalAberto = false;
  }

  async removerDaPagina() {
    if (!this.livroSelecionado) return;

    const titulo = this.livroSelecionado.titulo;

    await updateDoc(
      doc(this.firestore, 'livros', this.livroSelecionado.id),
      {
        status: 'removido'
      }
    );

    this.toastService.mostrar(`${titulo} removido de Lendo Agora!`);

    this.fecharModal();
  }

  ngOnInit() {
    onAuthStateChanged(this.auth, async (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      this.usuarioId = user.uid;

      const livrosRef = collection(this.firestore, 'livros');

      const q = query(
        livrosRef,
        where('usuarioId', '==', user.uid),
        where('status', '==', 'lendo')
      );

      collectionData(q, { idField: 'id' }).subscribe(async data => {
        this.livros = data;

        for (const livro of this.livros) {
          if (livro.progresso >= 100 && livro.status !== 'concluido') {
            await updateDoc(doc(this.firestore, 'livros', livro.id), {
              status: 'concluido',
              concluidoEm: new Date()
            });
          }
        }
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

  async toggleFavorito(livro: any) {
    const novoEstado = !livro.favorito;

    const livroRef = doc(
      this.firestore,
      'livros',
      livro.id
    );

    await updateDoc(livroRef, {
      favorito: novoEstado
    });

    if (novoEstado) {
      this.toastService.favoritoAdicionado(livro.titulo);
    } else {
      this.toastService.favoritoRemovido(livro.titulo);
    }
  }

  voltarPagina() {
    this.router.navigate(['/menu']);
  }

  abrirInicio() {
    this.router.navigate(['/inicio']);
  }

  abrirPesquisa() {
    this.router.navigate(['/pesquisa']);
  }

  aoRolarPagina(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.mostrarBotaoTopo = scrollTop > 300;
  }

  async irParaTopo() {
    await this.content.scrollToTop(500);
  }

}