import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  
  {
    path: 'cadastro',
    loadComponent: () => import('./cadastro/cadastro.page').then( m => m.CadastroPage)
  },
  {
    path: 'inicio',
    loadComponent: () => import('./inicio/inicio.page').then( m => m.InicioPage)
  },
  {
    path: 'menu',
    loadComponent: () => import('./menu/menu.page').then( m => m.MenuPage)
  },
  {
    path: 'favoritos',
    loadComponent: () => import('./favoritos/favoritos.page').then( m => m.FavoritosPage)
  },
  {
    path: 'lendo-agora',
    loadComponent: () => import('./lendo-agora/lendo-agora.page').then( m => m.LendoAgoraPage)
  },
  {
    path: 'concluidos',
    loadComponent: () => import('./concluidos/concluidos.page').then( m => m.ConcluidosPage)
  },
  {
    path: 'colecoes',
    loadComponent: () => import('./colecoes/colecoes.page').then( m => m.ColecoesPage)
  },
  {
    path: 'pesquisa',
    loadComponent: () => import('./pesquisa/pesquisa.page').then( m => m.PesquisaPage)
  },
  {
    path: 'leitor',
    loadComponent: () => import('./leitor/leitor.page').then( m => m.LeitorPage)
  },
  {
    path: 'termos',
    loadComponent: () => import('./termos/termos.page').then( m => m.TermosPage)
  },
  {
    path: 'privacidade',
    loadComponent: () => import('./privacidade/privacidade.page').then( m => m.PrivacidadePage)
  },
  {
    path: 'sobre',
    loadComponent: () => import('./sobre/sobre.page').then( m => m.SobrePage)
  },
  {
    path: 'colecao-detalhe',
    loadComponent: () => import('./colecao-detalhe/colecao-detalhe.page').then( m => m.ColecaoDetalhePage)
  },

];