# Allure Beauty Studio

Site institucional demonstrativo da Cypher Sistemas para o mercado de beleza. Reúne seis especialidades, galeria do espaço, perfis ilustrativos, depoimentos fictícios e um fluxo de agendamento configurável.

## Executar localmente

O projeto usa HTML, CSS, JavaScript modular, GSAP, ScrollTrigger e Lenis para a abertura. As entradas das seções seguintes usam Intersection Observer e a Web Animations API. A publicação é estática.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abra [http://127.0.0.1:8000](http://127.0.0.1:8000). Use o servidor HTTP para que o navegador possa importar os módulos JavaScript.

Com as dependências de desenvolvimento instaladas, também é possível executar `npm run dev -- --host 127.0.0.1`.

## Publicação estática

No Render, crie um Static Site com `npm ci && npm run build` como comando de build e `dist` como diretório de publicação. A política é servida diretamente em `/privacidade.html`. [Documentação do Render](https://render.com/docs/static-sites)

```powershell
npm run build
npm run preview -- --host 127.0.0.1
```

Em outras hospedagens, envie `index.html`, `privacidade.html` e `assets/` juntos, preservando os caminhos relativos.

Mantenha `noindex` enquanto for uma demonstração. Caso haja um endereço público para compartilhamento, atualize `og:image` em `index.html` com a URL absoluta da fotografia. Antes de ativar um estúdio real, revise também os perfis ilustrativos, os depoimentos e a política de privacidade. Complete a identificação do controlador, o canal de privacidade e os detalhes de tratamento da operação real.

## Configurações comerciais

Edite `assets/js/config.js`. O WhatsApp recebe o número internacional com o código do país e o DDD. O Instagram aceita um nome de usuário com ou sem `@`, ou a URL HTTPS do perfil. Os demais campos incluem e-mail, cidade, estado, endereço, horários, URL da Cypher Sistemas e modo demonstrativo.

Com WhatsApp válido, os botões abrem uma mensagem geral ou personalizada pelo serviço selecionado. Sem número configurado, abrem o modal demonstrativo. O campo `demo` controla a identificação dos dados demonstrativos. O `noindex` é mantido no HTML para valer mesmo com JavaScript desativado.

## Abertura e rolagem

O Hero abre com a composição comercial completa. A rolagem controla a timeline reversível de olhar, cabelos e autocuidado. O ScrollTrigger fixa o Hero durante a sequência e libera o conteúdo seguinte ao final. Desktop e mobile usam fotos e máscaras próprias.

A composição definitiva funciona com JavaScript desativado, movimento reduzido ou falha nas fotos da sequência. Nas seções seguintes, as entradas são executadas uma vez por visita, conforme o elemento entra na tela. Textos e fotos ficam visíveis sem JavaScript. O Lenis suaviza a roda do mouse em desktops com ponteiro preciso e mantém a rolagem por toque nativa.

## Arquivos e manutenção

- `assets/images/hero/motion/` reúne os sete WebP exclusivos da abertura, numerados na ordem editorial. Os demais diretórios de imagens atendem às respectivas seções.
- `originais/hero/` guarda os PNGs de origem fora dos arquivos de publicação.
- `assets/css/base.css` reúne fontes locais, tokens e componentes comuns. `assets/css/site.css` define layouts, seções e regras responsivas.
- `assets/js/motion.js` mantém a abertura e a rolagem original. `assets/js/section-motion.js` aplica as entradas após a abertura. `assets/js/main.js` concentra navegação, diálogos, galeria, depoimentos e configuração comercial.
- As licenças OFL de Cormorant Garamond e Manrope estão em `assets/fonts/`. Os avisos de licença do GSAP e do Lenis estão em `assets/js/vendor/`.
