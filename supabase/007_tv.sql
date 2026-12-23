-- Supercopa TV: tipo do vídeo, atleta e número da edição (as edições antigas vivem no arquivo do site, por isso o número)
alter table public.media drop constraint if exists media_kind_check;
alter table public.media add constraint media_kind_check check (kind in ('foto','video','jogo','gol','melhores','bastidor'));
alter table public.media add column if not exists player_id uuid references public.players(id) on delete set null;
alter table public.media add column if not exists edition_number integer;
