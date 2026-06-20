import { Component, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, collection, addDoc } from '@angular/fire/firestore';

import { IonContent } from '@ionic/angular/standalone';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-pesquisa',
  templateUrl: './pesquisa.page.html',
  styleUrls: ['./pesquisa.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule]
})
export class PesquisaPage {

  @ViewChild(IonContent)
  content!: IonContent;

  termoBusca: string = '';
  resultados: any[] = [];
  carregando: boolean = false;
  usuarioId: string = '';
  timeoutBusca: any;
  mostrarBotaoTopo = false;

  livroAdicionandoId: string = '';
  progressoAdicao = 0;
  mensagemAdicao = '';

  constructor(
    private router: Router,
    private auth: Auth,
    private firestore: Firestore,
    private toastService: ToastService
  ) {
    onAuthStateChanged(this.auth, (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      this.usuarioId = user.uid;
    });
  }

  aoDigitar() {
    clearTimeout(this.timeoutBusca);

    this.timeoutBusca = setTimeout(() => {
      if (this.termoBusca.trim().length >= 3) {
        this.buscarLivros();
      }

      if (this.termoBusca.trim().length === 0) {
        this.resultados = [];
      }
    }, 500);
  }

  async buscarLivros() {
    if (!this.termoBusca.trim()) return;

    this.carregando = true;
    this.resultados = [];

    try {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(this.termoBusca)}&limit=10&lang=por`;
      const response = await fetch(url);
      const data = await response.json();

      this.resultados = data.docs.map((livro: any) => ({
        titulo: livro.title || 'Sem título',
        autor: livro.author_name?.[0] || 'Autor desconhecido',
        capa: livro.cover_i
          ? `https://covers.openlibrary.org/b/id/${livro.cover_i}-M.jpg`
          : 'assets/logo.png',
        isbn: livro.isbn?.[0] || '',
        paginas: livro.number_of_pages_median || 0
      }));

    } catch (error) {
      console.error('Erro ao buscar livros:', error);
      this.toastService.mostrar('Não foi possível buscar os livros.');
    }

    this.carregando = false;
  }

  async buscarUrlGutenberg(titulo: string, autor: string): Promise<string> {
  try {
    const query = encodeURIComponent(`${titulo} ${autor}`);
    const response = await fetch(`https://gutendex.com/books/?search=${query}`);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      return `https://www.gutenberg.org/ebooks/${data.results[0].id}`;
    }

  } catch (error) {
    console.warn('Erro ao buscar livro:', error);
  }

  return '';
}

  gerarChaveLivro(livro: any): string {
    return `${livro.titulo}-${livro.autor}-${livro.isbn}`;
  }

  estaAdicionando(livro: any): boolean {
    return this.livroAdicionandoId === this.gerarChaveLivro(livro);
  }

  async adicionarLivro(livro: any) {
    const chave = this.gerarChaveLivro(livro);

    if (this.livroAdicionandoId) {
      return;
    }

    try {
      if (!this.usuarioId) {
        this.toastService.mostrar('Você precisa estar logado para adicionar livros.');
        return;
      }

      this.livroAdicionandoId = chave;
      this.progressoAdicao = 20;
      this.mensagemAdicao = 'Preparando livro...';

      this.toastService.mostrar('Preparando livro para a biblioteca...');

      this.progressoAdicao = 45;
      this.mensagemAdicao = 'Buscando texto disponível...';

      const urlGutenberg = await this.buscarUrlGutenberg(livro.titulo, livro.autor);

      this.progressoAdicao = 75;
      this.mensagemAdicao = 'Salvando na biblioteca...';

      await addDoc(collection(this.firestore, 'livros'), {
        titulo: livro.titulo,
        autor: livro.autor,
        capa: livro.capa,
        isbn: livro.isbn,
        paginas: livro.paginas,

        progresso: 0,
        paginaAtual: 0,
        favorito: false,
        colecoes: [],
        status: 'biblioteca',

        urlPdf: urlGutenberg,
        origem: 'api',

        usuarioId: this.usuarioId,
        criadoEm: new Date()
      });

      this.progressoAdicao = 100;
      this.mensagemAdicao = 'Livro adicionado!';

      this.toastService.livroAdicionado(livro.titulo);

    } catch (error) {
      console.error('Erro ao adicionar livro:', error);
      this.toastService.mostrar('Não foi possível adicionar o livro.');

    } finally {
      setTimeout(() => {
        this.livroAdicionandoId = '';
        this.progressoAdicao = 0;
        this.mensagemAdicao = '';
      }, 700);
    }
  }

  voltarPagina() {
    this.router.navigate(['/inicio']);
  }

  abrirInicio() {
    this.router.navigate(['/inicio']);
  }

  abrirLendoAgora() {
    this.router.navigate(['/lendo-agora']);
  }

  aoRolarPagina(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.mostrarBotaoTopo = scrollTop > 300;
  }

  async irParaTopo() {
    await this.content.scrollToTop(500);
  }
}