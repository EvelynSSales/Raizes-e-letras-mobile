import { Component, OnInit, NgZone } from '@angular/core'; // Adicionado NgZone
import { CommonModule } from '@angular/common';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { ToastService } from './services/toast.service';
import { Router } from '@angular/router'; // Adicionado Router
// IMPORTAÇÕES DO FIREBASE PARA FIX DE ANDROID
import { 
  Auth, 
  onAuthStateChanged, 
  getRedirectResult, 
  setPersistence, 
  indexedDBLocalPersistence 
} from '@angular/fire/auth';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [
    CommonModule,
    IonApp,
    IonRouterOutlet
  ],
})
export class AppComponent implements OnInit {

  toastMensagem = '';
  mostrarToastCustom = false;

  constructor(
    private toastService: ToastService, // Mantido logic dos colegas
    private auth: Auth,                // Injetado para o Google
    private router: Router,            // Injetado para redirecionar
    private ngZone: NgZone             // Injetado para acordar o Angular
  ) {
    // LOGICA DOS COLEGAS (TOAST) - MANTIDA INTACTA
    this.toastService.toast$.subscribe((mensagem) => {
      this.toastMensagem = mensagem;
      this.mostrarToastCustom = true;

      setTimeout(() => {
        this.mostrarToastCustom = false;
      }, 2000);
    });
  }

  async ngOnInit() {
    // --- LOGICA DOS COLEGAS (MODO ESCURO) - MANTIDA INTACTA ---
    const temaSalvo = localStorage.getItem('tema');
    const modoEscuro = temaSalvo === 'dark';

    document.body.classList.toggle('dark', modoEscuro);
    document.documentElement.classList.toggle('dark', modoEscuro);
    document.body.classList.toggle('ion-palette-dark', modoEscuro);
    document.documentElement.classList.toggle('ion-palette-dark', modoEscuro);

    // --- SUA LÓGICA DE OURO (FIX ANDROID GOOGLE LOGIN) ---

    // 1. Força o app a guardar o login na memória interna (tira erro de tela branca)
    try {
      await setPersistence(this.auth, indexedDBLocalPersistence);
    } catch (e) {
      console.error("Erro na persistência:", e);
    }

    // 2. Captura o resultado do Google quando volta do navegador
    try {
      const result = await getRedirectResult(this.auth);
      if (result) {
        this.ngZone.run(() => {
          this.router.navigate(['/inicio'], { replaceUrl: true });
        });
      }
    } catch (error) {
      console.error("Erro no redirect:", error);
    }

    // 3. Monitoria Global (Se logar, vai para a biblioteca automaticamente)
    onAuthStateChanged(this.auth, (user) => {
      if (user) {
        // Se o usuário logar e estiver na tela de login, manda para o início
        if (this.router.url === '/' || this.router.url === '/home') {
          this.ngZone.run(() => {
            this.router.navigate(['/inicio'], { replaceUrl: true });
          });
        }
      }
    });
  }
}