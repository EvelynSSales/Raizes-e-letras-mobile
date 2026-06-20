import { Injectable } from '@angular/core';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { Filesystem, Directory } from '@capacitor/filesystem';

import JSZip from 'jszip';

export interface ArquivoLocal {
  titulo: string;
  nomeArquivo: string;
  caminhoArquivo: string;
  uriArquivo: string;
  tipoArquivo: 'pdf' | 'epub';
  origem: 'local';
  capa: string;
}

@Injectable({
  providedIn: 'root'
})
export class ArquivoService {

  async escolherArquivo(): Promise<ArquivoLocal | null> {
    const resultado = await FilePicker.pickFiles({
      types: [
        'application/pdf',
        'application/epub+zip'
      ],
      readData: true
    } as any);

    const arquivo = resultado.files[0];

    if (!arquivo) {
      return null;
    }

    const nomeOriginal = arquivo.name || 'arquivo';
    const extensao = nomeOriginal.split('.').pop()?.toLowerCase();

    if (extensao !== 'pdf' && extensao !== 'epub') {
      throw new Error('Formato inválido. Escolha apenas PDF ou EPUB.');
    }

    if (!arquivo.data) {
      throw new Error('Não foi possível ler o arquivo.');
    }

    const nomeSeguro = `${Date.now()}-${nomeOriginal
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9.-]/g, '')}`;

    const caminhoArquivo = `livros/${nomeSeguro}`;

    await Filesystem.writeFile({
      path: caminhoArquivo,
      data: arquivo.data,
      directory: Directory.Data,
      recursive: true
    });

    const arquivoSalvo = await Filesystem.getUri({
      path: caminhoArquivo,
      directory: Directory.Data
    });

    let capa = '';

    if (extensao === 'epub') {
      try {
        const base64Limpo = this.limparBase64(arquivo.data);
        const arrayBuffer = this.base64ParaArrayBuffer(base64Limpo);

        capa = await this.gerarCapaEpub(arrayBuffer);
      } catch (error) {
        console.warn('Não foi possível gerar capa do EPUB:', error);
      }
    }

    if (!capa) {
      capa = extensao === 'pdf'
        ? this.gerarCapaPdfSimples(nomeOriginal.replace(/\.(pdf|epub)$/i, ''))
        : 'assets/capa-epub.png';
    }

    return {
      titulo: nomeOriginal.replace(/\.(pdf|epub)$/i, ''),
      nomeArquivo: nomeOriginal,
      caminhoArquivo,
      uriArquivo: arquivoSalvo.uri,
      tipoArquivo: extensao,
      origem: 'local',
      capa
    };
  }

  limparBase64(base64: string): string {
    return base64.includes(',')
      ? base64.split(',')[1]
      : base64;
  }

  base64ParaArrayBuffer(base64: string): ArrayBuffer {
    const binario = atob(base64);
    const tamanho = binario.length;
    const bytes = new Uint8Array(tamanho);

    for (let i = 0; i < tamanho; i++) {
      bytes[i] = binario.charCodeAt(i);
    }

    return bytes.buffer;
  }

  async gerarCapaEpub(arrayBuffer: ArrayBuffer): Promise<string> {
    try {
      const zip = await JSZip.loadAsync(arrayBuffer);

      const containerFile = zip.file('META-INF/container.xml');

      if (!containerFile) {
        return '';
      }

      const containerXml = await containerFile.async('string');
      const containerDoc = new DOMParser().parseFromString(containerXml, 'text/xml');

      const rootfile = containerDoc.querySelector('rootfile');
      const opfPath = rootfile?.getAttribute('full-path');

      if (!opfPath) {
        return '';
      }

      const opfFile = zip.file(opfPath);

      if (!opfFile) {
        return '';
      }

      const opfXml = await opfFile.async('string');
      const opfDoc = new DOMParser().parseFromString(opfXml, 'text/xml');

      const basePath = opfPath.includes('/')
        ? opfPath.substring(0, opfPath.lastIndexOf('/') + 1)
        : '';

      let coverId = '';

      const metaCover = opfDoc.querySelector('meta[name="cover"]');

      if (metaCover) {
        coverId = metaCover.getAttribute('content') || '';
      }

      let coverItem: Element | null = null;

      if (coverId) {
        coverItem = opfDoc.querySelector(`item[id="${coverId}"]`);
      }

      if (!coverItem) {
        const items = Array.from(opfDoc.querySelectorAll('item'));

        coverItem = items.find(item => {
          const href = item.getAttribute('href')?.toLowerCase() || '';
          const mediaType = item.getAttribute('media-type')?.toLowerCase() || '';

          return (
            mediaType.startsWith('image/') &&
            (
              href.includes('cover') ||
              href.includes('capa') ||
              href.includes('title')
            )
          );
        }) || null;
      }

      if (!coverItem) {
        return '';
      }

      const href = coverItem.getAttribute('href');

      if (!href) {
        return '';
      }

      const caminhoCapa = this.normalizarCaminho(basePath + href);
      const capaFile = zip.file(caminhoCapa);

      if (!capaFile) {
        return '';
      }

      const mediaType = coverItem.getAttribute('media-type') || 'image/jpeg';
      const capaBase64 = await capaFile.async('base64');

      const dataUrl = `data:${mediaType};base64,${capaBase64}`;

      return await this.redimensionarImagem(dataUrl);

    } catch (error) {
      console.warn('Não foi possível gerar capa do EPUB:', error);
      return '';
    }
  }

  normalizarCaminho(caminho: string): string {
    const partes: string[] = [];

    caminho.split('/').forEach(parte => {
      if (!parte || parte === '.') return;

      if (parte === '..') {
        partes.pop();
      } else {
        partes.push(parte);
      }
    });

    return partes.join('/');
  }

  redimensionarImagem(dataUrl: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();

      img.onload = () => {
        const largura = 260;
        const altura = 390;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        canvas.width = largura;
        canvas.height = altura;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, largura, altura);

        const proporcao = Math.max(
          largura / img.width,
          altura / img.height
        );

        const novaLargura = img.width * proporcao;
        const novaAltura = img.height * proporcao;

        const x = (largura - novaLargura) / 2;
        const y = (altura - novaAltura) / 2;

        ctx.drawImage(img, x, y, novaLargura, novaAltura);

        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };

      img.onerror = () => {
        resolve(dataUrl);
      };

      img.src = dataUrl;
    });
  }

  gerarCapaPdfSimples(titulo: string): string {
    const tituloSeguro = titulo
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const tituloCurto =
      tituloSeguro.length > 38
        ? tituloSeguro.substring(0, 38) + '...'
        : tituloSeguro;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="260" height="390" viewBox="0 0 260 390">
        <rect width="260" height="390" rx="18" fill="#faf9f7"/>
        <rect x="18" y="18" width="224" height="354" rx="16" fill="#ffffff" stroke="#BAC092" stroke-width="4"/>
        
        <rect x="70" y="55" width="120" height="145" rx="10" fill="#BAC092"/>
        <path d="M165 55 L190 80 L190 200 L70 200 L70 55 Z" fill="#BAC092"/>
        <path d="M165 55 L165 82 L190 82" fill="#DDE2C2"/>
        
        <text x="130" y="145" text-anchor="middle" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="#333">
          PDF
        </text>

        <text x="130" y="250" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="700" fill="#333">
          Arquivo local
        </text>

        <foreignObject x="35" y="270" width="190" height="75">
          <div xmlns="http://www.w3.org/1999/xhtml"
              style="font-family: Arial, sans-serif; font-size: 15px; color: #555; text-align: center; line-height: 1.3; word-wrap: break-word;">
            ${tituloCurto}
          </div>
        </foreignObject>
      </svg>
    `;

    return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
  }

}