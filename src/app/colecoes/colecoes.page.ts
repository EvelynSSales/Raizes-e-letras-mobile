import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import {
  Firestore,
  doc,
  docData,
  updateDoc,
  collection,
  getDocs,
  query,
  where
} from '@angular/fire/firestore';
import { IonContent } from '@ionic/angular/standalone';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-colecoes',
  templateUrl: './colecoes.page.html',
  styleUrls: ['./colecoes.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule
  ]
})
export class ColecoesPage implements OnInit {

  colecoes: string[] = [];

  usuarioId = '';

  modalExcluir = false;
  confirmouExclusao = false;
  colecaoSelecionada = '';

  constructor(
    private router: Router,
    private auth: Auth,
    private firestore: Firestore
  ) {}

  ngOnInit() {
    onAuthStateChanged(this.auth, (user) => {
      if (!user) {
        this.router.navigate(['/home']);
        return;
      }

      this.usuarioId = user.uid;

      const usuarioRef = doc(this.firestore, 'usuarios', user.uid);

      docData(usuarioRef).subscribe((data: any) => {
        this.colecoes = data?.colecoes || [];
      });
    });
  }

  abrirColecao(colecao: string) {
    this.router.navigate(['/colecao-detalhe'], {
      queryParams: {
        nome: colecao
      }
    });
  }

  abrirModalExcluir(colecao: string) {
    this.colecaoSelecionada = colecao;
    this.confirmouExclusao = false;
    this.modalExcluir = true;
  }

  fecharModalExcluir() {
    this.modalExcluir = false;
    this.confirmouExclusao = false;
    this.colecaoSelecionada = '';
  }

  async excluirColecao() {
    if (!this.confirmouExclusao || !this.colecaoSelecionada) return;

    const colecaoParaExcluir = this.colecaoSelecionada;

    const novasColecoes = this.colecoes.filter(
      colecao => colecao !== colecaoParaExcluir
    );

    await updateDoc(
      doc(this.firestore, 'usuarios', this.usuarioId),
      {
        colecoes: novasColecoes
      }
    );

    const livrosRef = collection(this.firestore, 'livros');

    const q = query(
      livrosRef,
      where('usuarioId', '==', this.usuarioId),
      where('colecoes', 'array-contains', colecaoParaExcluir)
    );

    const snapshot = await getDocs(q);

    for (const livroDoc of snapshot.docs) {
      const livro: any = livroDoc.data();

      const colecoesAtualizadas = (livro.colecoes || []).filter(
        (colecao: string) => colecao !== colecaoParaExcluir
      );

      await updateDoc(
        doc(this.firestore, 'livros', livroDoc.id),
        {
          colecoes: colecoesAtualizadas
        }
      );
    }

    this.fecharModalExcluir();
  }

  voltarPagina() {
    this.router.navigate(['/inicio']);
  }
}