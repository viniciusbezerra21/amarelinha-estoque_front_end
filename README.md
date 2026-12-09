# Amarelinho — Gestão de Estoque

Aplicação React com Vite integrada à API REST Spring Boot.

## Desenvolvimento

```sh
npm install
npm run dev
```

Configure `VITE_API_BASE_URL` no `.env` para apontar à API (por padrão, `http://localhost:8080`).

## Imagens de produtos

No desenvolvimento local, o formulário aceita JPEG, PNG, WebP e GIF de até 5 MB. Ao salvar o produto, o servidor de desenvolvimento do Vite grava o arquivo em `public/images/` e envia o caminho `/images/<arquivo>` para a API no campo `fotoUrl`.

Esse upload local é apenas uma conveniência de desenvolvimento: o endpoint `POST /__local-images` só existe no servidor Vite e aceita conexões locais. Em produção, configure armazenamento e upload no backend ou em um serviço de arquivos; arquivos em `public/` são estáticos e não podem ser gravados por uma aplicação publicada.

## Validação

```sh
npm run build
npm run lint
```
# amarelinha-estoque_front_end
