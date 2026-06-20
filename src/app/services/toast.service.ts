import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ToastService {

  private toastSubject = new Subject<string>();

  toast$ = this.toastSubject.asObservable();

  mostrar(mensagem: string) {
    this.toastSubject.next(mensagem);
  }

  livroRemovido(titulo: string) {
    this.mostrar(`${titulo} removido!`);
  }

  favoritoAdicionado(titulo: string) {
    this.mostrar(`${titulo} adicionado aos favoritos!`);
  }

  favoritoRemovido(titulo: string) {
    this.mostrar(`${titulo} removido dos favoritos!`);
  }

  livroAdicionado(titulo: string) {
    this.mostrar(`${titulo} adicionado à biblioteca!`);
  }

  colecaoCriada(nome: string) {
    this.mostrar(`Coleção "${nome}" criada!`);
  }
}