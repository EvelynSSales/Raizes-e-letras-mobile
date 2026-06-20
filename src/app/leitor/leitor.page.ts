import { Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';

import { IonContent } from '@ionic/angular/standalone';

import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';

import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';

import { SafePipe } from '../safe.pipe';
import { LeitorService } from '../services/leitor.service';

import ePub from 'epubjs';

@Component({
  selector: 'app-leitor',
  templateUrl: './leitor.page.html',
  styleUrls: ['./leitor.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    SafePipe
  ]
})
export class LeitorPage implements OnInit, OnDestroy {

  livroId: string = '';
  usuarioId: string = '';

  urlPdf: string = '';
  titulo: string = '';
  autor: string = '';

  origem: string = '';
  tipo: string = '';
  caminhoArquivo: string = '';
  uriArquivo: string = '';

  modoTexto: boolean = false;
  modoEpubVisual: boolean = false;
  modoPdfVisual: boolean = false;

  urlIframe: string = '';

  paginas: string[] = [];
  paginaAtual: number = 0;
  totalPaginas: number = 0;

  carregandoLeitor: boolean = false;
  progresso: number = 0;

  controlesVisiveis = true;

  epubBook: any = null;
  epubRendition: any = null;
  epubCfi: string = '';
  salvandoEpub: boolean = false;
  locationsEpubGeradas = false;
  virandoPaginaEpub = false;

  touchInicioX = 0;
  touchInicioY = 0;
  touchFimX = 0;
  touchFimY = 0;

  animacaoPagina: 'slide-esquerda' | 'slide-direita' | '' = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private auth: Auth,
    private firestore: Firestore,
    private leitorService: LeitorService,
    private ngZone: NgZone
  ) {}

  ngOnInit() {
    onAuthStateChanged(this.auth, async (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      this.usuarioId = user.uid;

      this.route.queryParams.subscribe(async params => {
        this.livroId = params['livroId'] || '';

        this.origem = params['origem'] || '';
        this.tipo = params['tipo'] || '';
        this.caminhoArquivo = params['caminhoArquivo'] || '';
        this.uriArquivo = params['uriArquivo'] || '';

        if (this.livroId) {
          await this.carregarLivro();
        }
      });
    });
  }

  ngOnDestroy() {
    this.destruirEpub();
  }

  alternarControles() {
    this.controlesVisiveis = !this.controlesVisiveis;

    if (this.modoEpubVisual && this.epubRendition) {
      setTimeout(() => {
        this.reajustarEpub();
      }, 320);
    }
  }

  async reajustarEpub() {
    if (!this.epubRendition) {
      return;
    }

    try {
      const location = this.epubRendition.currentLocation?.();
      const cfi = location?.start?.cfi || this.epubCfi || undefined;

      this.epubRendition.resize('100%', '100%');

      if (cfi) {
        await this.epubRendition.display(cfi);
      }
    } catch (error) {
      console.error('Erro ao reajustar EPUB:', error);
    }
  }

  iniciarToque(event: TouchEvent) {
    this.touchInicioX = event.changedTouches[0].screenX;
    this.touchInicioY = event.changedTouches[0].screenY;
  }

  finalizarToque(event: TouchEvent) {
    this.touchFimX = event.changedTouches[0].screenX;
    this.touchFimY = event.changedTouches[0].screenY;

    this.verificarArraste();
  }

  verificarArraste() {
    if (this.virandoPaginaEpub) {
      return;
    }

    const distanciaX = this.touchFimX - this.touchInicioX;
    const distanciaY = this.touchFimY - this.touchInicioY;

    const minimoArraste = 80;

    if (Math.abs(distanciaX) < minimoArraste) {
      return;
    }

    if (Math.abs(distanciaY) > Math.abs(distanciaX)) {
      return;
    }

    if (distanciaX < 0) {
      this.animarTrocaPagina('proxima');
      this.proximaPagina();
    } else {
      this.animarTrocaPagina('anterior');
      this.paginaAnterior();
    }
  }

  animarTrocaPagina(direcao: 'proxima' | 'anterior') {
    this.animacaoPagina = direcao === 'proxima'
      ? 'slide-esquerda'
      : 'slide-direita';

    setTimeout(() => {
      this.animacaoPagina = '';
    }, 280);
  }

  limparModos() {
    this.modoTexto = false;
    this.modoEpubVisual = false;
    this.modoPdfVisual = false;

    this.urlIframe = '';

    this.paginas = [];
    this.totalPaginas = 0;

    this.locationsEpubGeradas = false;

    this.destruirEpub();
  }

  destruirEpub() {
    try {
      if (this.epubRendition) {
        this.epubRendition.destroy();
      }

      if (this.epubBook) {
        this.epubBook.destroy();
      }
    } catch (error) {
      console.warn('Erro ao destruir EPUB:', error);
    }

    this.epubRendition = null;
    this.epubBook = null;
  }

  async carregarLivro() {
    this.carregandoLeitor = true;
    this.limparModos();

    const livroRef = doc(this.firestore, 'livros', this.livroId);
    const livroDoc = await getDoc(livroRef);

    if (!livroDoc.exists()) {
      this.router.navigate(['/inicio']);
      return;
    }

    const livro: any = livroDoc.data();

    this.titulo = livro.titulo || '';
    this.autor = livro.autor || 'Arquivo local';

    this.urlPdf = livro.urlPdf || '';

    this.origem = livro.origem || this.origem;
    this.tipo = livro.tipo || this.tipo;
    this.caminhoArquivo = livro.caminhoArquivo || this.caminhoArquivo;
    this.uriArquivo = livro.uriArquivo || this.uriArquivo;

    this.paginaAtual = livro.paginaAtual || 0;
    this.progresso = livro.progresso || 0;
    this.epubCfi = livro.epubCfi || '';

    if (livro.status === 'biblioteca' || livro.status === 'removido') {
      await updateDoc(
        doc(this.firestore, 'livros', this.livroId),
        {
          status: 'lendo'
        }
      );
    }

    if (this.origem === 'local') {
      await this.carregarArquivoLocal();
      return;
    }

    if (this.urlPdf) {
      await this.carregarTextoDaApi();
      return;
    }

    this.carregandoLeitor = false;
  }

  async carregarArquivoLocal() {
    this.carregandoLeitor = true;

    try {
      if (!this.caminhoArquivo) {
        throw new Error('Caminho do arquivo local não encontrado.');
      }

      if (this.tipo === 'epub') {
        await this.abrirEpubLocalVisualmente();
        return;
      }

      if (this.tipo === 'pdf') {
        await this.abrirPdfEmAppExterno();
        return;
      }

      throw new Error('Tipo de arquivo local não suportado.');

    } catch (error) {
      console.error('Erro ao carregar arquivo local:', error);

      this.limparModos();
      this.carregandoLeitor = false;
    }
  }

  async abrirPdfEmAppExterno() {
    try {
      const arquivo = await Filesystem.getUri({
        path: this.caminhoArquivo,
        directory: Directory.Data
      });

      await FileOpener.open({
        filePath: arquivo.uri,
        contentType: 'application/pdf'
      });

      this.carregandoLeitor = false;

      await this.router.navigate(['/inicio']);

    } catch (error) {
      console.error('Erro ao abrir PDF externo:', error);

      this.modoTexto = false;
      this.modoEpubVisual = false;
      this.modoPdfVisual = true;
      this.urlIframe = '';
      this.carregandoLeitor = false;
    }
  }

  async abrirEpubLocalVisualmente() {
    try {
      const arquivo = await Filesystem.readFile({
        path: this.caminhoArquivo,
        directory: Directory.Data
      });

      const arrayBuffer = await this.converterArquivoParaArrayBuffer(arquivo.data);

      this.modoTexto = false;
      this.modoPdfVisual = false;
      this.modoEpubVisual = true;
      this.carregandoLeitor = false;

      setTimeout(async () => {
        await this.renderizarEpub(arrayBuffer);
      }, 100);

    } catch (error) {
      console.error('Erro ao abrir EPUB visualmente:', error);

      this.limparModos();
      this.carregandoLeitor = false;
    }
  }

  async renderizarEpub(arrayBuffer: ArrayBuffer) {
    const elemento = document.getElementById('epub-viewer');

    if (!elemento) {
      console.error('Container do EPUB não encontrado.');
      return;
    }

    elemento.innerHTML = '';

    this.destruirEpub();

    this.epubBook = ePub(arrayBuffer);

    this.epubRendition = this.epubBook.renderTo('epub-viewer', {
      width: '100%',
      height: '100%',
      spread: 'none',
      flow: 'paginated'
    });

    this.epubRendition.on('rendered', () => {
      this.aplicarTemaEpub();
      this.ativarCliqueDentroDoEpub();
    });

    await this.epubBook.ready;

    this.registrarTemasEpub();
    this.aplicarTemaEpub();

    this.epubRendition.on('relocated', async (location: any) => {
      await this.salvarProgressoEpub(location);
    });

    if (this.epubCfi) {
      await this.epubRendition.display(this.epubCfi);
    } else {
      await this.epubRendition.display();
    }

    this.aplicarTemaEpub();

    setTimeout(() => {
      this.ativarCliqueDentroDoEpub();
    }, 200);

    setTimeout(async () => {
      try {
        await this.epubBook.locations.generate(500);

        this.locationsEpubGeradas = true;

        if (this.epubCfi) {
          await this.salvarProgressoEpub({
            start: {
              cfi: this.epubCfi
            }
          });
        }

      } catch (error) {
        console.warn('Não foi possível gerar locations do EPUB:', error);
        this.locationsEpubGeradas = false;
      }
    }, 300);
  }

  registrarTemasEpub() {
    if (!this.epubRendition) return;

    this.epubRendition.themes.register('claro', {
      'html, body': {
        'background': '#faf9f7 !important',
        'color': '#222222 !important'
      },
      'p, span, div, li, blockquote': {
        'color': '#222222 !important'
      },
      'h1, h2, h3, h4, h5, h6': {
        'color': '#222222 !important'
      },
      'a': {
        'color': '#7b8444 !important'
      }
    });

    this.epubRendition.themes.register('escuro', {
      'html, body': {
        'background': '#121212 !important',
        'color': '#f5f5f5 !important'
      },
      'p, span, div, li, blockquote': {
        'color': '#f5f5f5 !important'
      },
      'h1, h2, h3, h4, h5, h6': {
        'color': '#f5f5f5 !important'
      },
      'a': {
        'color': '#bac092 !important'
      },
      'img': {
        'background': 'transparent !important'
      }
    });
  }

  aplicarTemaEpub() {
    if (!this.epubRendition) return;

    const temaSalvo = localStorage.getItem('tema');
    const temaEpub = temaSalvo === 'dark' ? 'escuro' : 'claro';

    this.epubRendition.themes.select(temaEpub);

    const viewer = document.getElementById('epub-viewer');

    if (viewer) {
      viewer.style.background = temaSalvo === 'dark' ? '#121212' : '#faf9f7';
      viewer.style.color = temaSalvo === 'dark' ? '#f5f5f5' : '#222222';
    }
  }

  ativarCliqueDentroDoEpub() {
    if (!this.epubRendition) return;

    const contents = this.epubRendition.getContents?.() || [];

    contents.forEach((content: any) => {
      const documento = content.document;

      if (!documento) return;

      if ((documento as any).controlesAtivados) {
        return;
      }

      (documento as any).controlesAtivados = true;

      let inicioX = 0;
      let inicioY = 0;

      documento.addEventListener('click', (event: MouseEvent) => {
        const alvo = event.target as HTMLElement;

        if (alvo?.closest?.('a')) {
          return;
        }

        this.ngZone.run(() => {
          this.alternarControles();
        });
      });

      documento.addEventListener('touchstart', (event: TouchEvent) => {
        inicioX = event.changedTouches[0].screenX;
        inicioY = event.changedTouches[0].screenY;
      });

      documento.addEventListener('touchend', (event: TouchEvent) => {
        const fimX = event.changedTouches[0].screenX;
        const fimY = event.changedTouches[0].screenY;

        const distanciaX = fimX - inicioX;
        const distanciaY = fimY - inicioY;

        const minimoArraste = 80;

        if (Math.abs(distanciaX) < minimoArraste) {
          return;
        }

        if (Math.abs(distanciaY) > Math.abs(distanciaX)) {
          return;
        }

        if (this.virandoPaginaEpub) {
          return;
        }

        this.ngZone.run(() => {
          if (distanciaX < 0) {
            this.animarTrocaPagina('proxima');
            this.proximaPagina();
          } else {
            this.animarTrocaPagina('anterior');
            this.paginaAnterior();
          }
        });
      });
    });
  }

  async salvarProgressoEpub(location: any) {
    if (!location?.start?.cfi) return;
    if (this.salvandoEpub) return;

    this.salvandoEpub = true;

    try {
      const cfi = location.start.cfi;

      let progressoCalculado = this.progresso || 0;

      if (this.locationsEpubGeradas && this.epubBook?.locations) {
        try {
          progressoCalculado = Math.round(
            this.epubBook.locations.percentageFromCfi(cfi) * 100
          );
        } catch {
          progressoCalculado = this.progresso || 0;
        }
      }

      if (progressoCalculado < 0) progressoCalculado = 0;
      if (progressoCalculado > 100) progressoCalculado = 100;

      if (
        progressoCalculado === 0 &&
        this.progresso > 0 &&
        !this.locationsEpubGeradas
      ) {
        this.epubCfi = cfi;

        await updateDoc(
          doc(this.firestore, 'livros', this.livroId),
          {
            epubCfi: cfi,
            status: 'lendo'
          }
        );

        return;
      }

      if (progressoCalculado < this.progresso && this.progresso > 0) {
        progressoCalculado = this.progresso;
      }

      const concluido = progressoCalculado >= 100;

      const dados: any = {
        epubCfi: cfi,
        progresso: progressoCalculado,
        status: concluido ? 'concluido' : 'lendo'
      };

      if (concluido) {
        dados.concluidoEm = new Date();
      }

      await updateDoc(
        doc(this.firestore, 'livros', this.livroId),
        dados
      );

      this.epubCfi = cfi;
      this.progresso = progressoCalculado;

    } catch (error) {
      console.error('Erro ao salvar progresso do EPUB:', error);
    } finally {
      setTimeout(() => {
        this.salvandoEpub = false;
      }, 500);
    }
  }

  async converterArquivoParaArrayBuffer(data: string | Blob): Promise<ArrayBuffer> {
    if (data instanceof Blob) {
      return await data.arrayBuffer();
    }

    return this.base64ParaArrayBuffer(data);
  }

  base64ParaArrayBuffer(base64: string): ArrayBuffer {
    const base64Limpo = base64.includes(',')
      ? base64.split(',')[1]
      : base64;

    const binario = atob(base64Limpo);
    const tamanho = binario.length;
    const bytes = new Uint8Array(tamanho);

    for (let i = 0; i < tamanho; i++) {
      bytes[i] = binario.charCodeAt(i);
    }

    return bytes.buffer;
  }

  async carregarTextoDaApi() {
    this.carregandoLeitor = true;

    try {
      const texto = await this.leitorService.buscarTextoPorUrl(this.urlPdf);

      if (!texto || !texto.trim()) {
        throw new Error('Texto vazio');
      }

      this.paginas = this.leitorService.dividirEmPaginas(texto);
      this.totalPaginas = this.paginas.length;

      if (this.paginaAtual >= this.totalPaginas) {
        this.paginaAtual = 0;
      }

      this.modoTexto = true;
      this.urlIframe = '';

    } catch (error) {
      console.warn('Não foi possível carregar como texto:', error);

      this.modoTexto = false;
      this.paginas = [];
      this.totalPaginas = 0;

      const ehGutenberg = this.urlPdf.includes('gutenberg.org');

      if (ehGutenberg) {
        this.urlIframe = '';
      } else {
        this.urlIframe = `https://docs.google.com/viewer?url=${encodeURIComponent(this.urlPdf)}&embedded=true`;
      }
    }

    this.carregandoLeitor = false;
  }

  private calcularProgressoAtual(): number {
    if (this.totalPaginas <= 0) return 0;

    return this.leitorService.calcularProgresso(
      this.paginaAtual,
      this.totalPaginas
    );
  }

  async proximaPagina() {
    if (this.modoEpubVisual && this.epubRendition) {
      if (this.virandoPaginaEpub) {
        return;
      }

      this.virandoPaginaEpub = true;

      try {
        await this.epubRendition.next();
      } catch (error) {
        console.error('Erro ao avançar página do EPUB:', error);
      } finally {
        setTimeout(() => {
          this.virandoPaginaEpub = false;
        }, 350);
      }

      return;
    }

    if (this.modoPdfVisual) {
      return;
    }

    if (this.paginaAtual < this.totalPaginas - 1) {
      this.paginaAtual++;
      await this.salvarProgresso();
    }
  }

  async paginaAnterior() {
    if (this.modoEpubVisual && this.epubRendition) {
      if (this.virandoPaginaEpub) {
        return;
      }

      this.virandoPaginaEpub = true;

      try {
        await this.epubRendition.prev();
      } catch (error) {
        console.error('Erro ao voltar página do EPUB:', error);
      } finally {
        setTimeout(() => {
          this.virandoPaginaEpub = false;
        }, 350);
      }

      return;
    }

    if (this.modoPdfVisual) {
      return;
    }

    if (this.paginaAtual > 0) {
      this.paginaAtual--;
      await this.salvarProgresso();
    }
  }

  async salvarProgresso() {
    if (this.modoEpubVisual || this.modoPdfVisual) {
      return;
    }

    const progresso = this.calcularProgressoAtual();

    const concluido =
      progresso >= 100 ||
      this.paginaAtual >= this.totalPaginas - 1;

    const dados: any = {
      paginaAtual: this.paginaAtual,
      progresso: progresso,
      status: concluido ? 'concluido' : 'lendo'
    };

    if (concluido) {
      dados.concluidoEm = new Date();
    }

    await updateDoc(
      doc(this.firestore, 'livros', this.livroId),
      dados
    );

    this.progresso = progresso;

    if (concluido) {
      this.router.navigate(['/concluidos']);
    }
  }

  voltarPagina() {
    this.router.navigate(['/inicio']);
  }
}