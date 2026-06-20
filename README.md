# Raízes e Letras 📚

Aplicativo mobile de biblioteca pessoal desenvolvido com Ionic + Angular + Firebase.

## 📱 Telas

* ✅ Tela de Login
* ✅ Tela de Cadastro
* ✅ Biblioteca (cards dos livros com capa, progresso e favoritos)
* ✅ Pesquisa de livros (Open Library API)
* ✅ Lendo Agora (lista de livros em leitura + leitor de PDF)
* ✅ Coleções
* ✅ Menu lateral (Favoritos, Concluídos, Mudar Tema, Sair)

## 🔥 Firebase

* Authentication (login e cadastro por e-mail/senha)
* Cloud Firestore (coleções: `livros` e `usuarios`)

## 🛠️ Tecnologias

* Ionic Framework
* Angular 17+
* TypeScript
* Capacitor
* Firebase (Authentication + Firestore)
* Open Library API
* Gutendex API / Project Gutenberg
* Capacitor File Picker / Filesystem / File Opener
* EPUB.js
* Google Docs Viewer

## 📂 Leitura de arquivos
O aplicativo permite adicionar arquivos locais nos formatos `EPUB` e `PDF`.

### 📘 Arquivos EPUB
Os arquivos `EPUB` podem ser lidos diretamente dentro do aplicativo, mantendo sua estrutura de leitura, imagens e progresso salvo automaticamente.

### 📄 Arquivos PDF
Os arquivos `PDF` podem precisar ser abertos em um leitor externo instalado no dispositivo. Como a leitura ocorre fora do aplicativo, o progresso não é atualizado automaticamente.

Por isso, o usuário pode `informar manualmente`:

* A página em que parou;
* O total de páginas do PDF.

Com essas informações, o aplicativo calcula e salva a porcentagem de leitura na biblioteca.

## 👥 Grupo 08

* Evelyn Sales
* Geovanna Paz
* Jorge Luiz

## 🚀 Como executar o projeto

### Instale as dependências:
```bash 
npm install
```

### Execute no navegador:
```bash 
ionic serve
```

### Para gerar e sincronizar o app Android:
```bash
ionic build
npx cap sync android
```

### Para rodar no dispositivo Android:
```bash 
npx cap run android
```

> ⚠️ Necessário configurar o Firebase no arquivo `src/environments/environment.ts`
