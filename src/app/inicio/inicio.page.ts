import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router'; 
import { Auth, onAuthStateChanged, getRedirectResult } from '@angular/fire/auth';
import { Firestore, collection, collectionData, doc, docData, updateDoc, deleteDoc, query, where, addDoc, setDoc } from '@angular/fire/firestore';
import { IonContent } from '@ionic/angular/standalone';
import { ToastService } from '../services/toast.service';
import { ArquivoService } from '../services/arquivo.service';


@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule,
    RouterLink,
  ]
})
export class InicioPage implements OnInit {

  @ViewChild(IonContent)
  content!: IonContent;

  nomeUsuario: string = '';
  ordemAZ: boolean = true;

  modalAberto: boolean = false;
  criandoColecao: boolean = false;

  novaColecao: string = '';
  livros: any[] = [];
  colecoes: string[] = [];

  usuarioId: string = '';
  livroSelecionado: any = null;

  mostrarBotaoTopo = false;

  botaoX = window.innerWidth - 80;
  botaoY = window.innerHeight - 150;

  arrastandoBotao = false;
  botaoMoveu = false;

  offsetX = 0;
  offsetY = 0;

  modalPaginaPdfAberto = false;

  paginaPdfAtual: number | null = null;
  totalPaginasPdf: number | null = null;

  constructor(
    private router: Router,
    private auth: Auth,
    private firestore: Firestore,
    private toastService: ToastService,
    private arquivoService: ArquivoService
  ) {}

  async ngOnInit() {
    
     try {
      // Isso "finaliza" o login que veio do redirecionamento do navegador
      await getRedirectResult(this.auth);
    } catch (error) {
      console.error('Erro ao processar retorno do Google:', error);
    }

    const xSalvo = localStorage.getItem('botaoArquivoX');
    const ySalvo = localStorage.getItem('botaoArquivoY');

    if (xSalvo && ySalvo) {
      const tamanhoBotao = 58;

      const limiteX = window.innerWidth - tamanhoBotao;
      const limiteY = window.innerHeight - tamanhoBotao;

      this.botaoX = Math.max(0, Math.min(Number(xSalvo), limiteX));
      this.botaoY = Math.max(0, Math.min(Number(ySalvo), limiteY));
    }

   onAuthStateChanged(this.auth, (user) => { 
  if (!user) {
    
    setTimeout(() => {
      if (!this.auth.currentUser) {
        this.router.navigate(['/home']);
      }
    }, 2000);
    return;
  }
  this.usuarioId = user.uid;

      // Busca nome e coleções do usuário em tempo real
      const usuarioRef = doc(this.firestore, 'usuarios', user.uid);

      docData(usuarioRef).subscribe((usuario: any) => {
        //BUSCA DE NOME COM FALLBACK PARA GOOGLE ---
        if (usuario) {
          // Se existir no Firestore, usa o nome de lá. Se não, tenta o nome do Google.
          this.nomeUsuario = usuario['nomeUsuario'] || user.displayName || 'Usuário';
          this.colecoes = usuario['colecoes'] || [];
        } else {
          // Caso o documento no Firestore ainda não exista (comum no primeiro login Google)
          this.nomeUsuario = user.displayName || 'Usuário';
          this.colecoes = [];
        }
        // Se a coleção selecionada foi apagada enquanto o modal estava aberto,
        // o modal continua aberto, mas a lista atualiza sozinha.
        if (this.criandoColecao && this.colecoes.includes(this.novaColecao.trim())) {
          this.criandoColecao = false;
          this.novaColecao = '';
        }
      });
      
      // Busca livros do usuário em tempo real
      const livrosRef = collection(this.firestore, 'livros');

      const q = query(livrosRef, where('usuarioId', '==', user.uid));

      collectionData(q, { idField: 'id' }).subscribe(data => {
        this.livros = data;

        if (this.ordemAZ) {
          this.livros.sort((a, b) => a.titulo?.localeCompare(b.titulo));
        }
      });
    });
  }

  abrirMenu() {
    this.router.navigate(['/menu']);
  }

  abrirColecoes() {
    this.router.navigate(['/colecoes']);
  }
  
  abrirLendoAgora() {
    this.router.navigate(['/lendo-agora']);
  }
  
  abrirPesquisa() {
    this.router.navigate(['/pesquisa']);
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
  
  alternarOrdem() {
    this.ordemAZ = !this.ordemAZ;

    this.livros.sort((a, b) =>
      this.ordemAZ
        ? a.titulo?.localeCompare(b.titulo)
        : b.titulo?.localeCompare(a.titulo)
    );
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

  async removerLivro() {
    if (!this.livroSelecionado) return;

    const titulo = this.livroSelecionado.titulo;

    try {
      await deleteDoc(
        doc(this.firestore, 'livros', this.livroSelecionado.id)
      );

      this.fecharModal();

      this.toastService.livroRemovido(titulo);

    } catch (error) {
      console.error('Erro ao remover livro:', error);
    }
  }

  abrirModal(livro: any) {
    this.livroSelecionado = livro;
    this.modalAberto = true;
  }

  fecharModal() {
    this.modalAberto = false;
    this.criandoColecao = false;
    this.novaColecao = '';
  }

  async adicionarLivroNaColecao(colecao: string) {
    if (!this.livroSelecionado) return;

    // Segurança extra: se a coleção foi apagada, não deixa adicionar nela.
    if (!this.colecoes.includes(colecao)) {
      this.toastService.mostrar('Essa coleção não existe mais!');
      return;
    }

    const colecoesLivro = this.livroSelecionado.colecoes || [];

    if (colecoesLivro.includes(colecao)) {
      this.toastService.mostrar(
        `${this.livroSelecionado.titulo} já está nessa coleção!`
      );
      return;
    }

    try {
      await updateDoc(
        doc(this.firestore, 'livros', this.livroSelecionado.id),
        {
          colecoes: [...colecoesLivro, colecao]
        }
      );

      this.fecharModal();

      this.toastService.mostrar(
        `${this.livroSelecionado.titulo} adicionado à coleção ${colecao}!`
      );

    } catch (error) {
      console.error('Erro ao adicionar livro na coleção:', error);
    }
  }

  async salvarColecao(event?: Event) {
    event?.preventDefault();
    event?.stopPropagation();

    const nome = this.novaColecao.trim();

    if (!nome) {
      return;
    }

    if (!this.usuarioId) {
      this.toastService.mostrar('Usuário não encontrado.');
      return;
    }

    const jaExiste = this.colecoes.some(
      colecao => colecao.trim().toLowerCase() === nome.toLowerCase()
    );

    if (jaExiste) {
      this.toastService.mostrar('Essa coleção já existe!');
      return;
    }

    const novasColecoes = [...this.colecoes, nome];

    try {
      await setDoc(
        doc(this.firestore, 'usuarios', this.usuarioId),
        {
          colecoes: novasColecoes
        },
        {
          merge: true
        }
      );

      this.colecoes = novasColecoes;
      this.novaColecao = '';
      this.criandoColecao = false;

      this.toastService.mostrar('Coleção criada com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar coleção:', error);
      this.toastService.mostrar('Não foi possível criar a coleção.');
    }
  }

  aoRolarPagina(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.mostrarBotaoTopo = scrollTop > 300;
  }

  async irParaTopo() {
    await this.content.scrollToTop(500);
  }

  async adicionarArquivoLocal() {
    try {
      const user = this.auth.currentUser;

      if (!user) {
        this.toastService.mostrar('Você precisa estar logado para adicionar arquivos.');
        return;
      }

      const arquivo = await this.arquivoService.escolherArquivo();

      if (!arquivo) {
        return;
      }

      const livroLocal = {
        usuarioId: user.uid,

        titulo: arquivo.titulo,
        autor: 'Arquivo local',
        capa: arquivo.capa || 'assets/capa-padrao.png',

        tipo: arquivo.tipoArquivo,
        origem: arquivo.origem,

        nomeArquivo: arquivo.nomeArquivo,
        caminhoArquivo: arquivo.caminhoArquivo,
        uriArquivo: arquivo.uriArquivo,

        progresso: 0,
        paginaAtual: 0,
        favorito: false,
        colecoes: [],
        status: 'biblioteca',

        criadoEm: new Date()
      };

      await addDoc(
        collection(this.firestore, 'livros'),
        livroLocal
      );

      this.toastService.mostrar('Arquivo adicionado à biblioteca!');

    } catch (error) {
      console.error('Erro ao adicionar arquivo:', error);
      this.toastService.mostrar('Não foi possível adicionar o arquivo.');
    }
  }

  iniciarArraste(event: PointerEvent) {
    event.preventDefault();

    this.arrastandoBotao = true;
    this.botaoMoveu = false;

    const alvo = event.currentTarget as HTMLElement;
    alvo.setPointerCapture(event.pointerId);

    const inicioX = event.clientX;
    const inicioY = event.clientY;

    this.offsetX = event.clientX - this.botaoX;
    this.offsetY = event.clientY - this.botaoY;

    const mover = (moveEvent: PointerEvent) => {
      if (!this.arrastandoBotao) return;

      const novoX = moveEvent.clientX - this.offsetX;
      const novoY = moveEvent.clientY - this.offsetY;

      const tamanhoBotao = 58;

      const limiteX = window.innerWidth - tamanhoBotao;
      const limiteY = window.innerHeight - tamanhoBotao;

      this.botaoX = Math.max(0, Math.min(novoX, limiteX));
      this.botaoY = Math.max(0, Math.min(novoY, limiteY));

      const distanciaX = Math.abs(moveEvent.clientX - inicioX);
      const distanciaY = Math.abs(moveEvent.clientY - inicioY);

      if (distanciaX > 5 || distanciaY > 5) {
        this.botaoMoveu = true;
      }
    };

    const soltar = () => {
      this.arrastandoBotao = false;

      localStorage.setItem('botaoArquivoX', String(this.botaoX));
      localStorage.setItem('botaoArquivoY', String(this.botaoY));

      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };

    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  }

  async clicarBotaoArquivo() {
    if (this.botaoMoveu) {
      this.botaoMoveu = false;
      return;
    }

    await this.adicionarArquivoLocal();
  }

  abrirModalPaginaPdf() {
    if (!this.livroSelecionado) return;

    this.paginaPdfAtual = this.livroSelecionado.paginaAtual || null;
    this.totalPaginasPdf = this.livroSelecionado.paginas || null;

    this.modalPaginaPdfAberto = true;
  }

  fecharModalPaginaPdf() {
    this.modalPaginaPdfAberto = false;
    this.paginaPdfAtual = null;
    this.totalPaginasPdf = null;
  }

  async salvarPaginaPdf() {
    if (!this.livroSelecionado) return;

    const paginaAtual = Number(this.paginaPdfAtual);
    const totalPaginas = Number(this.totalPaginasPdf);

    if (!paginaAtual || !totalPaginas) {
      this.toastService.mostrar('Informe a página atual e o total de páginas.');
      return;
    }

    if (paginaAtual < 1 || totalPaginas < 1) {
      this.toastService.mostrar('As páginas precisam ser maiores que zero.');
      return;
    }

    if (paginaAtual > totalPaginas) {
      this.toastService.mostrar('A página atual não pode ser maior que o total.');
      return;
    }

    const progresso = Math.round((paginaAtual / totalPaginas) * 100);

    const concluido = progresso >= 100;

    const dados: any = {
      paginaAtual,
      paginas: totalPaginas,
      progresso,
      status: concluido ? 'concluido' : 'lendo'
    };

    if (concluido) {
      dados.concluidoEm = new Date();
    }

    try {
      await updateDoc(
        doc(this.firestore, 'livros', this.livroSelecionado.id),
        dados
      );

      this.toastService.mostrar(`Progresso atualizado para ${progresso}%!`);

      this.fecharModalPaginaPdf();
      this.fecharModal();

    } catch (error) {
      console.error('Erro ao salvar progresso do PDF:', error);
      this.toastService.mostrar('Não foi possível atualizar o progresso.');
    }
  }

}