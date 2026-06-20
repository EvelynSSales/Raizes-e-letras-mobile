//tá responsavel apenas pela lógica do leitor

import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LeitorService {

  private CHARS_PER_PAGE = 1000;

  async buscarTextoPorUrl(urlPdf: string): Promise<string> {
    try {
      const match = urlPdf.match(/\/(\d+)/);
      const id = match ? match[1] : null;

      const urlTexto = id
        ? `https://corsproxy.io/?https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`
        : urlPdf;

      const response = await fetch(urlTexto);
      return await response.text();

    } catch (error) {
      console.error('Erro ao buscar texto:', error);
      return '';
    }
  }

  dividirEmPaginas(texto: string): string[] {
    const paginas: string[] = [];

    for (let i = 0; i < texto.length; i += this.CHARS_PER_PAGE) {
      paginas.push(texto.slice(i, i + this.CHARS_PER_PAGE));
    }

    return paginas;
  }

  calcularProgresso(paginaAtual: number, totalPaginas: number): number {
    if (totalPaginas === 0) return 0;
    return Math.min(
      100,
      Math.round(((paginaAtual + 1) / totalPaginas) * 100)
    );
  }
}