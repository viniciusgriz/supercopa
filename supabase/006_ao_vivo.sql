-- 22/12/2026: lances do painel rápido, formação de cada time na partida e pesos da nota (ajustáveis no painel).
alter table public.events drop constraint if exists events_type_check;
alter table public.events add constraint events_type_check check (type in (
  'gol','gol_contra','amarelo','vermelho',
  'chute_gol','chute_fora','drible','desarme','defesa','penalti_defendido','penalti_perdido','erro_gol','sub'));
comment on column public.events.assist_player_id is 'Gol: quem deu a assistência. Substituição (sub): quem entrou (player_id = quem saiu).';

alter table public.matches add column if not exists home_formation text;
alter table public.matches add column if not exists away_formation text;

insert into public.settings (key, value) values ('nota', '{
  "base": 6, "min": 3, "max": 10,
  "gol": 1.0, "assist": 0.6, "chute_gol": 0.2, "chute_fora": 0, "drible": 0.15, "desarme": 0.15,
  "defesa": 0.3, "penalti_defendido": 1.0, "penalti_perdido": -0.6, "gol_contra": -0.8, "erro_gol": -0.5,
  "amarelo": -0.5, "vermelho": -1.5,
  "gk_gol_sofrido": -0.3, "gk_sem_sofrer": 0.5, "vitoria": 0.3, "derrota": -0.2,
  "publica": true
}'::jsonb) on conflict (key) do nothing;

-- posição de cada titular na formação (0 = goleiro, 1..5 = linha); nulo = banco
alter table public.match_players add column if not exists slot smallint;
