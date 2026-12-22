# Moldes dos posts de anúncio dos times (2027)

Gera, para cada time, um post 1080×1350 no estilo dos posts da Champions 2023, com a camisa do time
em cada card e o espaço do rosto transparente (a foto do atleta vai por baixo do molde no Canva).

- `kits.py` recorta o tronco de cada camisa a partir das fotos de vitrine (pasta `src/`, não versionada:
  são as fotos que o Griz mandou em 22/12/2026) e grava em `kits/`.
- `gen.py` monta fundo, escudo, nome do time, cards, nomes e logo; lê os elencos de `teams.json`.
- Caminhos absolutos apontam para a área de trabalho do Claude; ajuste antes de rodar em outro lugar.
