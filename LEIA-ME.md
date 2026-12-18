# Supercopa Racha · central oficial

Site do campeonato com placar ao vivo, classificação, mata-mata, estatísticas e perfil de cada atleta.

- **Site público:** a pasta `docs/` é publicada pelo GitHub Pages. Ninguém precisa de conta para ver.
- **Painel da organização:** abra o site e toque em "Organização" no rodapé (ou vá em `#/admin`). Entra só quem está na tabela `admins` do banco.
- **Banco de dados e tempo real:** Supabase, projeto `supercopa` (São Paulo). Tudo o que o painel grava aparece na hora em todos os celulares.

## O que fica no banco

| Tabela | O que guarda |
|---|---|
| `editions` | Cada edição: datas, local, regulamento, critérios de desempate, campeão |
| `teams` | As 8 equipes de cada edição: nome, sigla, grupo, cores, escudo, uniforme, foto |
| `players` | A pessoa (atravessa edições): nome, foto, pé, posição |
| `rosters` | Em que equipe o atleta jogou em cada edição, número, capitão, goleiro |
| `matches` | Jogos, cronômetro (horário do servidor), pênaltis, craque, link do YouTube |
| `events` | Gols, gols contra, assistências e cartões |
| `match_players` | Quem jogou cada partida e a posição no campo |
| `selections`, `selection_players` | Seleção da rodada |
| `awards`, `award_candidates` | Premiações |
| `sponsors`, `news`, `media`, `settings` | Patrocinadores, notícias, galeria, redes sociais |
| `audit_log` | Tudo o que foi alterado no painel, por quem e quando |

## Como atualizar o site

```
npm install
npm run build
rm -rf docs && cp -r dist docs
git add -A && git commit -m "atualiza site" && git push
```

Para adicionar outro organizador ao painel, crie o login dele no Supabase (Authentication → Users → Add user) e rode no SQL Editor:

```
insert into public.admins (email) values ('email@dele.com');
```

## Visual e histórico (18/12/2026, noite)
- Escudos dos 8 times em `public/escudos/` (recortados da gravação enviada pelo Griz). Para trocar por uma versão mais nítida: Painel → Equipes → escudo.
- Capa da home usa a arte "Super Champions" do Griz (`public/arte/trofeu.jpg`, só o troféu).
- Hall da fama: edições 01 a 06 com foto, campeão e premiados; tabela, artilharia e assistências de 2024, 2025 e 2026 transcritas do Copa Fácil e do site antigo. Ficam na coluna `editions.archive` (jsonb). Fotos em `public/historia/`.
- Seleção histórica (votação de jul/2025): `settings.selecao_historica`, fotos em `public/selecao/`.
- `supabase/historico.py` gera o SQL dessas edições (`003_historico.sql`).
- Mata-mata mostra "2º colocado", "Vencedor Q1" etc. até o primeiro jogo da fase de classificação.
