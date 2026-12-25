# Zuh's health

Página pessoal da Zuh com a agenda combinada com o Dadilson: comer bem,
descansar bem e ganhar peso com calma. O conteúdo vai sendo atualizado à
medida que o plano avança.

## Estrutura

- `index.html` — a página
- `styles.css` — o aspeto visual
- `app.js` — checklist diária e botão de instalação
- `manifest.webmanifest` — o ficheiro que permite instalar o site no
  telemóvel como se fosse uma app (PWA)
- `service-worker.js` — guarda a página no telemóvel para abrir offline;
  ao atualizar o site, subir o número da versão em `CACHE_NAME`
- `icon.svg` e `` — ícones da app

## Publicação

Site estático publicado com GitHub Pages a partir da branch `main`.
