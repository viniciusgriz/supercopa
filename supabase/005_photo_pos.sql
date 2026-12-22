-- 22/12/2026: enquadramento da foto do jogador ("x y zoom"), ajustável no painel.
alter table public.players add column if not exists photo_pos text;
