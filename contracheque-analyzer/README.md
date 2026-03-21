# Analisador de contracheque

Ferramenta **React + Vite** para ler holerite **no navegador** (PDF com texto ou imagem com OCR). Os dados **não são enviados** a servidores. Pensada para uso **local** ou empacotada como **executável** (Electron/Tauri), enquanto o **site institucional** fica no seu domínio.

## Configurar link do site principal

Por padrão o site principal aponta para **Coppo Advocacia** (`coppoadvocacia.com.br`). Para alterar, edite `src/siteConfig.ts` (`SITE_PRINCIPAL_URL`, `SITE_PRINCIPAL_LABEL`, `SITE_PRINCIPAL_NAME`, `SITE_PRINCIPAL_URL_DISPLAY`).

## Rodar

```bash
cd contracheque-analyzer
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Executável (.exe)

Este repositório gera um site estático + JavaScript. Para `.exe` de desktop, empacote com **Electron** ou **Tauri** apontando para o `dist/` ou para `npm run dev` em modo empacotado.

## Privacidade

Leitura com **PDF.js** e **Tesseract.js** no próprio aparelho. PDF só imagem (escaneado) funciona melhor como PNG/JPG para OCR.
