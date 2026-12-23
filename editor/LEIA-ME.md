# Edição dos vídeos dos jogos

## Melhores momentos (o que vai para a Supercopa TV)

`python3 edita.py momentos.json saida/`, com `trechos` no lugar de `partes` (modelo em `exemplo-momentos.json`). Sai um vídeo deitado do jogo (abertura, lances com placar, aviso de gol, replay lento, placar final) e um corte vertical por gol. Cada trecho é um arquivo curto: uns 10 segundos antes do lance e uns 10 depois. O jogo completo não passa pelo editor: vai direto para o YouTube.

## Jogo inteiro com placar (se um dia precisar)

`python3 edita.py jogo.json saida/` gera o jogo inteiro (abertura, placar com relógio, aviso de gol, replay em câmera lenta, encerramento) e um corte vertical por gol. Precisa de ffmpeg e Pillow. Modelo em `exemplo.json`.

1. Descobrir em que segundo do arquivo o juiz apita. `relogio` é o segundo do jogo quando o arquivo começa: se o apito foi aos 4 s, `relogio` = -4. Na segunda parte do mesmo tempo, continua de onde a primeira parou.
2. Pegar os gols do banco (o segundo é o do toque no painel):

```sql
select m.code, e.period, e.second, e.type, t.name time_do_gol, p.name, a.name assist
from events e join matches m on m.id=e.match_id join teams t on t.id=e.team_id
left join players p on p.id=e.player_id left join players a on a.id=e.assist_player_id
where e.type in ('gol','gol_contra') order by m.sort, e.period, e.second;
```

3. Conferir cada gol no vídeo e pôr `no_video` (segundo exato no arquivo) e `foco` (0 = esquerda, 1 = direita) para o corte vertical.
4. Sem painel, os gols podem vir por mensagem: quem fez e o minuto.

O replay entra 5 s depois do gol e cobre a comemoração; o som e o relógio seguem normais.

## Formato dos cortes

Um vídeo vertical só (1080x1920) serve para Reels, TikTok, Shorts e Stories. Placar, nome do gol, vídeo e marca ficam entre y=250 e y=1490, porque fora dali os aplicativos põem nome, legenda e botões. A marca vem de `apresenta` ou, na falta dela, do primeiro item de `patrocinadores`.

## Celulares

- Vídeo de iPhone vem em HDR; o editor converte a cor sozinho (sem isso a imagem sai lavada). Deixa a edição bem mais lenta no jogo inteiro.
- Vídeo a 30 quadros por segundo (caso do Samsung que grava os jogos) ganha quadros intermediários só no replay, para a câmera lenta não engasgar.
- Vídeo em pé é aceito no corte, mas perde as laterais do campo. No jogo inteiro fica com barras pretas. Gravar sempre com o celular deitado.
