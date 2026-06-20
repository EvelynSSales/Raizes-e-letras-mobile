import { Injectable } from '@angular/core';

import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithCredential,
  indexedDBLocalPersistence,
  setPersistence
} from '@angular/fire/auth';

import { FirebaseAuthentication } from '@capacitor-firebase/authentication';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private auth: Auth) {
    setPersistence(this.auth, indexedDBLocalPersistence);
  }

  cadastrar(email: string, senha: string) {
    return createUserWithEmailAndPassword(this.auth, email, senha);
  }

  login(email: string, senha: string) {
    return signInWithEmailAndPassword(this.auth, email, senha);
  }

  async logout() {
    await Promise.allSettled([
      signOut(this.auth),
      FirebaseAuthentication.signOut()
    ]);
  }

  async loginComGoogle() {
    try {
      // limpa a última conta google usada antes de abrir a escolha de e-mail
      try {
        await FirebaseAuthentication.signOut();
      } catch (erro) {
        console.warn('Nenhuma sessão Google para limpar.');
      }

      const result = await FirebaseAuthentication.signInWithGoogle();

      console.log('Resultado do Google:', result);

      const idToken = result.credential?.idToken;
      const accessToken = result.credential?.accessToken;

      if (!idToken && !accessToken) {
        throw new Error('O Google não retornou token de autenticação.');
      }

      const credential = GoogleAuthProvider.credential(
        idToken ?? null,
        accessToken ?? null
      );

      return await signInWithCredential(this.auth, credential);

    } catch (error: any) {
      console.error('Erro ao fazer login com Google:', error);
      throw error;
    }
  }
}