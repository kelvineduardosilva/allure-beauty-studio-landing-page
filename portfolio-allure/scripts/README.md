# Captura de portfólio da Cypher Sistemas

O perfil [allure.json](allure.json) registra o roteiro, os enquadramentos e as opções de exportação da Allure Beauty Studio. Os arquivos usam o prefixo `forma` conforme o padrão de nomes do briefing. As capturas e os vídeos registram a página inicial. A galeria, o carrossel de depoimentos, o agendamento demonstrativo e o menu mobile são acionados pelos controles do próprio site.

## Gerar o material da Allure

Use Node.js 22.12 ou superior, Chrome ou Chromium, FFmpeg com `libx264` e FFprobe. Instale as dependências da automação no diretório de scripts.

```powershell
npm.cmd --prefix portfolio-assets/scripts ci
python -m http.server 4386 --bind 127.0.0.1
```

Em outro terminal, execute a captura e a validação. Mantenha o servidor e o acesso ao mapa original do Google Maps disponíveis até o fim.

```powershell
node portfolio-assets/scripts/run.mjs
node portfolio-assets/scripts/run.mjs --mode verify
```

Use `--chrome`, `--ffmpeg`, `--ffprobe` ou `--playwright` para apontar para instalações locais. A captura avança a rolagem, o relógio de JavaScript e as animações do navegador a cada quadro. O FFmpeg codifica a sequência em H.264. Reserve espaço para os quadros intermediários na pasta `portfolio-assets/.work` ou indique outra pasta com `--work`.

## Reutilizar em outro projeto

Copie o perfil e passe o novo caminho com `--config`. Atualize `url`, `project`, `output`, `headerSelector`, `ready` e `fonts` para o projeto alvo. `--url`, `--project` e `--output` também aceitam ajustes para uma execução.

| Campo | Uso |
| --- | --- |
| `desktop` e `mobile` | Viewport em pixels CSS, escala do PNG, escala do vídeo e velocidade da rolagem em pixels CSS por segundo. Use dimensões finais pares para H.264 em `yuv420p`. |
| `fps`, `heroHold`, `hold` e `footerHold` | Taxa de quadros e tempos de permanência em segundos. |
| `sections` | Lista de capturas pareadas. Cada item aceita `selector`, `offset` e ajustes por dispositivo. Use `position: "start"` ou `"end"` para os extremos. |
| `tour` | Percurso por seleção de elementos ou pelo fim de um ScrollTrigger. Cada parada pode ajustar `hold`, `speed` e `actions`. Uma ação pode conferir abertura de diálogo ou de `details`, texto ou atributo depois de uma interação. |
| `showcase` | Tempo de permanência, duração do fade e cor de fundo do MP4. Os PNGs das composições preservam a transparência. O último fade retorna à Hero. Para repetir a apresentação no site, use o atributo `loop` no player. |

| Modo | Etapa |
| --- | --- |
| `inspect` | Mede posições e dimensões. |
| `screenshots` | Gera PNGs. `--still` seleciona um enquadramento pelo nome. |
| `navigation` | Captura e codifica os vídeos de navegação. |
| `frames` e `encode` | Separa a captura dos quadros da montagem em MP4. Use o mesmo `--work` nas duas execuções. |
| `showcase` | Gera composições e a apresentação animada a partir dos PNGs já capturados. |
| `verify` | Verifica dimensões, transparência, codecs, cadência quadro a quadro e decodificação. Gera o relatório `verification.json` em `--work`. |

`--device desktop` e `--device mobile` limitam as etapas de captura e montagem de navegação. O normal é gerar a série completa antes de montar as composições.
