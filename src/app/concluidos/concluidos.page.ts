import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, collection, collectionData, doc, updateDoc, query, where } from '@angular/fire/firestore';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-concluidos',
  templateUrl: './concluidos.page.html',
  styleUrls: ['./concluidos.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule]
})
export class ConcluidosPage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  concluidos: any[] = [];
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
        where('usuarioId', '==', user.uid)
      );

      collectionData(q, { idField: 'id' }).subscribe(async data => {
        const livros = data as any[];

        for (const livro of livros) {
          if (livro.status !== 'concluido' && livro.progresso >= 100) {
            await updateDoc(doc(this.firestore, 'livros', livro.id), {
              status: 'concluido',
              concluidoEm: new Date()
            });
          }
        }

        this.concluidos = livros.filter((livro: any) =>
          livro.status === 'concluido'
        );
      });
    });
  }

  abrirLivro(livro: any) {
    this.router.navigate(['/leitor'], {
      queryParams: {
        livroId: livro.id,
        origem: livro.origem || '',
        tipo: livro.tipo || '',
        caminhoArquivo: livro.caminhoArquivo || '',
        uriArquivo: livro.uriArquivo || ''
      }
    });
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

    try {
      await updateDoc(
        doc(this.firestore, 'livros', this.livroSelecionado.id),
        {
          status: 'lendo',
          progresso: 0,
          paginaAtual: 0,
          concluidoEm: null
        }
      );

      this.toastService.mostrar(
        `${this.livroSelecionado.titulo} voltou para Lendo Agora!`
      );

      this.fecharModal();

    } catch (error) {
      console.error('Erro ao retornar livro:', error);
      this.toastService.mostrar('Não foi possível retornar o livro.');
    }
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