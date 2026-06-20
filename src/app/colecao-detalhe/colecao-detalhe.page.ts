import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, collection, collectionData, query, where, doc, updateDoc } from '@angular/fire/firestore';
import { IonContent } from '@ionic/angular/standalone';
import { ToastService } from '../services/toast.service';


@Component({
  selector: 'app-colecao-detalhe',
  templateUrl: './colecao-detalhe.page.html',
  styleUrls: ['./colecao-detalhe.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule
  ]
})

export class ColecaoDetalhePage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  nomeColecao = '';
  usuarioId = '';
  livros: any[] = [];

  modalAberto = false;
  livroSelecionado: any = null;
  mostrarBotaoTopo = false;

constructor(
  private router: Router,
  private route: ActivatedRoute,
  private auth: Auth,
  private firestore: Firestore,
  private toastService: ToastService
) {}

  ngOnInit() {
    this.nomeColecao = this.route.snapshot.queryParamMap.get('nome') || '';

    onAuthStateChanged(this.auth, (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      this.usuarioId = user.uid;

      const livrosRef = collection(this.firestore, 'livros');

      const q = query(
        livrosRef,
        where('usuarioId', '==', this.usuarioId),
        where('colecoes', 'array-contains', this.nomeColecao)
      );

      collectionData(q, { idField: 'id' }).subscribe(data => {
        this.livros = data;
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

  voltarPagina() {
    this.router.navigate(['/colecoes']);
  }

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

    const colecoesAtualizadas = (this.livroSelecionado.colecoes || [])
      .filter((c: string) => c !== this.nomeColecao);

    await updateDoc(
      doc(this.firestore, 'livros', this.livroSelecionado.id),
      {
        colecoes: colecoesAtualizadas
      }
    );

    this.fecharModal();

    this.toastService.mostrar(
      `${titulo} removido da coleção ${this.nomeColecao}!`
    );
  }

  async toggleFavorito(livro: any) {
    const novoEstado = !livro.favorito;

    await updateDoc(
      doc(this.firestore, 'livros', livro.id),
      {
        favorito: novoEstado
      }
    );

    if (novoEstado) {
      this.toastService.favoritoAdicionado(livro.titulo);
    } else {
      this.toastService.favoritoRemovido(livro.titulo);
    }
  }

  aoRolarPagina(event: any) {
    this.mostrarBotaoTopo = event.detail.scrollTop > 100;
  }

  async irParaTopo() {
    await this.content.scrollToTop(500);
  }
}