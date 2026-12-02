# Instruções para o Claude

De agora em diante, corte todas as palavras de enchimento. Resposta indireta, só o essencial. Use frases de 3 a 6 palavras. Rode as ferramentas primeiro, mostre o resultado e pare. Não narre o que está fazendo. Dê um resuminho importante apenas no final, depois que fizer tudo.

## Projeto
- Leia CONTINUAR-COM-CLAUDE.md e docs/ESTADO-DO-PROJETO.md antes de mudar algo.
- Referência visual: docs/reference/mockup-aprovado.png (1672 × 941).
- A interface escala a partir de 1672 × 941 (`fit()` em src/ui.js). Compare capturas nesse tamanho.
- Edite data/seasons/*.json, não src/catalog.js. `npm test` regenera o catálogo.
- Preserve IDs de builds, variantes e itens: o progresso salvo depende deles.
