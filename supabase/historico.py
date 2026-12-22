# Acervo histórico da Supercopa Racha (edições 01 a 07) e seleção histórica.
# Fontes: Copa Fácil (gravações de 18/12 e 20/12/2026), posts do Instagram @supercoparacha
# (artilheiros de cada edição, 05/07/2025; seleção histórica, 10/07/2025) e o que o Griz informou em 20/12/2026.
# Gera o SQL com:  python3 historico.py > 003_historico.sql
import json, sys
from jogos import MATCHES

def tbl(cols, rows):
    return {"cols": cols, "rows": [dict(zip(["team"] + cols, r)) for r in rows]}

FULL = ["P", "J", "V", "E", "D", "GP", "GC", "SG"]
SHORT = ["P", "J", "V", "E", "D"]

EDITIONS = [
    dict(year=2022, number=1, name="Supercopa Racha", subtitle="Copa do Mundo 2022", champion_name="Brasil", runner_up_name="Holanda",
         cover_url="historia/2022.jpg", cover_pos="50% 28%", status="encerrada",
         archive=dict(period="Dez 2022", theme="Copa do Mundo",
                      summary="A primeira Supercopa reuniu a turma na Barra de São Miguel em dezembro de 2022, com as seleções da Copa. O Brasil levantou a primeira taça e a Holanda ficou com o vice. Grinch foi o artilheiro, com 16 gols, e Taroba o melhor jogador.",
                      awards=[{"label": "Campeão", "name": "Brasil"}, {"label": "Artilheiro", "name": "Grinch", "detail": "16 gols"},
                              {"label": "Melhor jogador", "name": "Taroba"}],
                      scorers=[["Grinch", "", 16]],
                      photos=[{"url": "historia/fotos/2022-artilheiro-grinch.jpg", "caption": "Grinch, artilheiro com 16 gols"}],
                      pending="Melhor goleiro e números completos ainda em busca no acervo.",
                      coverage="parcial")),
    dict(year=2023, number=2, name="Supercopa Racha", subtitle="Champions League 2023", champion_name="Borussia Dortmund",
         cover_url="historia/2023.jpg", cover_pos="50% 62%", status="encerrada",
         archive=dict(period="Jun 2023", theme="Champions League",
                      summary="Os clubes europeus chegaram na segunda edição. O Borussia Dortmund foi campeão, Galego terminou na artilharia com 9 gols e Gatto ganhou o primeiro dos seus dois prêmios de melhor jogador.",
                      awards=[{"label": "Campeão", "name": "Borussia Dortmund"}, {"label": "Artilheiro", "name": "Galego", "detail": "9 gols"},
                              {"label": "Melhor jogador", "name": "Gatto"}],
                      scorers=[["Galego", "Borussia Dortmund", 9]],
                      photos=[{"url": "historia/fotos/2023-artilheiro-galego.jpg", "caption": "Galego, artilheiro com 9 gols"}],
                      pending="Melhor goleiro, revelação e números completos ainda em busca no acervo.",
                      coverage="parcial")),
    dict(year=2024, number=3, name="Supercopa Racha", subtitle="Brasileirão 2024", champion_name="Flamengo", runner_up_name="Vasco",
         cover_url="historia/2024-jan.jpg", cover_pos="62% 22%", status="encerrada",
         archive=dict(period="Jan 2024", theme="Brasileirão",
                      summary="O Super Brasileirão abriu 2024 com os clubes do país. O Flamengo foi campeão e o Vasco ficou com o vice. Coxinha fez 9 gols e foi o artilheiro, Gatto voltou a ser o melhor jogador e Nando Baiano foi o melhor goleiro.",
                      awards=[{"label": "Campeão", "name": "Flamengo"}, {"label": "Artilheiro", "name": "Coxinha", "detail": "9 gols"},
                              {"label": "Melhor jogador", "name": "Gatto"}, {"label": "Melhor goleiro", "name": "Nando Baiano"},
                              {"label": "Revelação", "name": "Igor Hasse"}],
                      scorers=[["Coxinha", "", 9], ["Betinho", "", 5, "parcial"], ["Arthur Gatto", "", 5, "parcial"], ["Finha", "", 4, "parcial"],
                               ["Rafael Leodino", "", 4, "parcial"], ["João Vilela", "", 3, "parcial"], ["Matheus Castro", "", 2, "parcial"]],
                      partial_note="Coxinha: total da edição (artilheiro). Os demais: artilharia parcial do 1º dia, publicada nos stories em 09/01/2024.",
                      # Campeões confirmados pelo Griz (o elenco completo do Flamengo ainda não está no acervo).
                      champions_known=["Kadu Bentes"],
                      photos=[{"url": "historia/fotos/2024-artilheiro-coxinha.jpg", "caption": "Coxinha, artilheiro com 9 gols"}],
                      pending="Números completos ainda em busca no acervo.",
                      coverage="parcial")),
    dict(year=2024, number=4, name="Supercopa Racha", subtitle="Supernordestão 2024", champion_name="CSA", runner_up_name="Sport", venue="Grand Bahama, Barra de São Miguel",
         starts_at="2024-12-20T12:00:00-03:00", ends_at="2024-12-22T22:00:00-03:00", cover_url="historia/2024-dez.jpg", cover_pos="50% 62%", status="encerrada",
         archive=dict(period="20–22 Dez 2024", theme="Supernordestão",
                      summary="Edição dos clubes do Nordeste, de 20 a 22 de dezembro de 2024. O Sport terminou a primeira fase invicto na liderança, mas o CSA venceu a final por 1 a 0. Griz foi o artilheiro, com 7 gols; Caio Lopes, o melhor jogador; Matheus Diniz, o melhor goleiro; e Cabeça, a revelação.",
                      final={"home": "Sport", "away": "CSA", "score": "0 × 1"},
                      champion_squad="Rommel, Galego Rodas, Kadu Bentes, Caio Bentes (Coxinha), Cabeça, Valentin, Ely, Lucca Borela, George",
                      champion_players=["Rommel", "Galego Rodas", "Kadu Bentes", "Coxinha", "Cabeça", "Valentin", "Ely", "Lucca Borela", "George"],
                      awards=[{"label": "Campeão", "name": "CSA"}, {"label": "Artilheiro", "name": "Griz", "detail": "7 gols"},
                              {"label": "Melhor jogador", "name": "Caio Lopes"}, {"label": "Melhor goleiro", "name": "Matheus Diniz"},
                              {"label": "Revelação", "name": "Cabeça"}, {"label": "Troféu Hans", "name": "Arthur Gatto", "hidden": True}],
                      teams=["Sport", "CSA", "Bahia", "Santa Cruz", "CRB", "Vitória", "Ceará"],
                      groups=[dict(name="1ª fase", **tbl(SHORT, [
                          ["Sport", 16, 6, 5, 1, 0], ["CSA", 12, 6, 3, 3, 0], ["Bahia", 10, 6, 3, 1, 2], ["Santa Cruz", 8, 6, 2, 2, 2],
                          ["CRB", 5, 6, 1, 2, 3], ["Vitória", 4, 6, 1, 1, 4], ["Ceará", 2, 6, 0, 2, 4]]))],
                      scorers=[["Griz", "Sport", 7], ["Borela", "CSA", 5], ["Jow", "Vitória", 4], ["Betinho", "CRB", 4],
                               ["Coxinha", "CSA", 3], ["Casado", "Bahia", 3], ["Nando", "CRB", 3], ["Cabeça Coc", "Bahia", 3],
                               ["Galego", "CSA", 3], ["Uchoa", "Santa Cruz", 3], ["Caio Lopes", "Sport", 3],
                               ["Caique", "Bahia", 2], ["Guila", "Santa Cruz", 2], ["Taroba", "Bahia", 2], ["Lucas Suruagy", "Sport", 2],
                               ["Negueba", "Santa Cruz", 2], ["Marcellus vovô", "Ceará", 2], ["Pedro Telles", "Bahia", 2], ["Márcio Neto", "Sport", 2],
                               ["Caio sarmento", "Ceará", 1], ["Gatto", "Santa Cruz", 1], ["Luiz Eugênio", "Santa Cruz", 1], ["Ely", "CSA", 1],
                               ["Glaube", "Santa Cruz", 1], ["Ruan", "CRB", 1], ["Taser", "CRB", 1], ["Teixeira", "CRB", 1],
                               ["Daniel Lucena", "Ceará", 1], ["Caio Vasco", "Ceará", 1], ["Omena", "Sport", 1], ["Bernardo", "Vitória", 1],
                               ["Troço", "Vitória", 1], ["Raul", "Vitória", 1], ["Pietro", "Vitória", 1], ["Henrique Suruagy", "Sport", 1]],
                      assists=[["Márcio Neto", "Sport", 5], ["Galego", "CSA", 2], ["Gui Sampaio", "CRB", 1], ["Caio Lopes", "Sport", 1],
                               ["José victor", "Santa Cruz", 1], ["Casado", "Bahia", 1], ["Pedro Telles", "Bahia", 1], ["Negueba", "Santa Cruz", 1],
                               ["Borela", "CSA", 1], ["Lucas Suruagy", "Sport", 1], ["Henrique Suruagy", "Sport", 1], ["Matheus Diniz", "Sport", 1]],
                      photos=[{"url": "historia/fotos/2024-artilheiro-griz.jpg", "caption": "Vini Griz, artilheiro com 7 gols"},
                              {"url": "historia/fotos/2024-revelacao-cabeca.jpg", "caption": "Cabeça, revelação"}],
                      source="Copa Fácil · Supernordestão 2024",
                      coverage="completo")),
    dict(year=2025, number=5, name="Supercopa Racha", subtitle="Supermundial 2025", champion_name="Real Madrid", runner_up_name="Inter Miami", venue="Grand Bahama",
         starts_at="2025-07-19T12:00:00-03:00", ends_at="2025-07-20T22:00:00-03:00", cover_url="historia/2025.jpg", cover_pos="50% 20%", status="encerrada",
         archive=dict(period="19–20 Jul 2025", theme="Supermundial",
                      summary="A quinta edição trouxe clubes do mundo inteiro, em 19 e 20 de julho de 2025. O Real Madrid terminou a primeira fase na liderança, passou pelo PSG na semifinal depois de um 2 a 2 e venceu o Inter Miami por 2 a 0 na final. Pedro Assis foi o artilheiro, com 4 gols; Caio Bebeto levou a Bola de Ouro e Matheus Diniz voltou a ser o melhor goleiro.",
                      awards=[{"label": "Campeão", "name": "Real Madrid"}, {"label": "Artilheiro", "name": "Pedro Assis", "detail": "4 gols"},
                              {"label": "Melhor jogador", "name": "Caio Bebeto"}, {"label": "Melhor goleiro", "name": "Matheus Diniz"},
                              {"label": "Revelação", "name": "Filgueira"}, {"label": "Puskás", "name": "Dos anjos"},
                              {"label": "Pior do campeonato", "name": "Guila", "hidden": True}],
                      teams=["Real Madrid", "PSG", "Flamengo", "Inter Miami", "Borussia Dortmund", "Chelsea", "Atlético de Madrid", "Palmeiras"],
                      groups=[dict(name="1ª fase", **tbl(SHORT, [
                          ["Real Madrid", 10, 4, 3, 1, 0], ["PSG", 9, 4, 3, 0, 1], ["Flamengo", 6, 4, 2, 0, 2], ["Inter Miami", 6, 4, 2, 0, 2],
                          ["Borussia Dortmund", 5, 4, 1, 2, 1], ["Chelsea", 4, 4, 1, 1, 2], ["Atlético de Madrid", 3, 4, 1, 0, 3],
                          ["Palmeiras", 2, 4, 0, 2, 2]]))],
                      final={"home": "Real Madrid", "away": "Inter Miami", "score": "2 × 0"},
                      scorers=[["Assis", "Real Madrid", 4], ["Dos anjos", "Chelsea", 4], ["João Farmácia", "Inter Miami", 4], ["Coxinha", "Real Madrid", 4],
                               ["Márcio Neto", "Flamengo", 3], ["Luís pedro", "Real Madrid", 3], ["Betinho", "Atlético de Madrid", 3],
                               ["Kadu", "Real Madrid", 2], ["Cabeça", "PSG", 2], ["Marlon", "PSG", 2], ["Davi Vilela", "Atlético de Madrid", 2],
                               ["Bebeto", "Real Madrid", 2], ["Casado", "Inter Miami", 2],
                               ["Soares", "Atlético de Madrid", 1], ["Lopes", "Inter Miami", 1], ["Bernardo Sarmento", "Palmeiras", 1], ["Suley", "Inter Miami", 1],
                               ["Artur Chagas", "Inter Miami", 1], ["Arthur villas", "Atlético de Madrid", 1], ["Gerson", "Palmeiras", 1],
                               ["Troço", "Borussia Dortmund", 1], ["Homberto", "PSG", 1], ["Cedrim", "Palmeiras", 1], ["mateus Mota", "PSG", 1],
                               ["Felipe Tenorio", "PSG", 1], ["André duobeatz", "Chelsea", 1], ["Heitor", "Flamengo", 1], ["Griz", "Flamengo", 1],
                               ["Ruan peixoto", "PSG", 1], ["Luiz Eugênio", "Borussia Dortmund", 1], ["Gui leahy", "PSG", 1], ["Omena", "Flamengo", 1],
                               ["Igor hasse", "Chelsea", 1], ["João Matheus", "Borussia Dortmund", 1]],
                      assists=[["Griz", "Flamengo", 2], ["Betinho", "Atlético de Madrid", 1], ["Soares", "Atlético de Madrid", 1],
                               ["Davi Vilela", "Atlético de Madrid", 1], ["Coxinha", "Real Madrid", 1], ["Pedro Telles", "Atlético de Madrid", 1],
                               ["Assis", "Real Madrid", 1], ["Heitor", "Flamengo", 1], ["Igor hasse", "Chelsea", 1], ["Homberto", "PSG", 1],
                               ["Gayo", "Palmeiras", 1]],
                      source="Copa Fácil · Supermundial Supercopa",
                      coverage="completo")),
    dict(year=2026, number=6, name="Supercopa Racha", subtitle="Supercopa do Mundo 2026", champion_name="França", runner_up_name="Japão", venue="Grand Bahama",
         starts_at="2026-01-10T12:00:00-03:00", ends_at="2026-01-11T22:00:00-03:00", cover_url="historia/2026.jpg", cover_pos="50% 22%", status="encerrada",
         archive=dict(period="10–11 Jan 2026", theme="Copa do Mundo",
                      summary="A Copa do Mundo voltou em janeiro de 2026. França e Japão saíram do Grupo A e decidiram o título: 6 a 4 para a França. Caio Valença fez 10 gols e foi o artilheiro, PH foi o melhor jogador e Felipe Tenório o melhor goleiro. Pelo Japão, Taroba liderou as assistências, com 6.",
                      final={"home": "França", "away": "Japão", "score": "6 × 4"},
                      awards=[{"label": "Campeão", "name": "França"}, {"label": "Artilheiro", "name": "Caio Valença", "detail": "10 gols"},
                              {"label": "Melhor jogador", "name": "PH"}, {"label": "Melhor goleiro", "name": "Felipe Tenório"}],
                      teams=["França", "Japão", "Holanda", "Brasil", "Inglaterra", "Espanha", "Portugal", "Alemanha", "Argentina", "Estados Unidos"],
                      groups=[dict(name="Grupo A", **tbl(FULL, [
                          ["França", 9, 4, 3, 0, 1, 8, 6, 2], ["Japão", 7, 4, 2, 1, 1, 7, 7, 0], ["Holanda", 5, 4, 1, 2, 1, 7, 5, 2],
                          ["Brasil", 4, 4, 1, 1, 2, 5, 5, 0], ["Inglaterra", 3, 4, 1, 0, 3, 3, 7, -4]])),
                              dict(name="Grupo B", **tbl(FULL, [
                          ["Espanha", 9, 4, 3, 0, 1, 6, 6, 0], ["Portugal", 7, 4, 2, 1, 1, 9, 6, 3], ["Alemanha", 7, 4, 2, 1, 1, 7, 6, 1],
                          ["Argentina", 4, 4, 1, 1, 2, 6, 5, 1], ["Estados Unidos", 1, 4, 0, 1, 3, 2, 7, -5]]))],
                      scorers=[["Caio Valença", "França", 10], ["Luzin", "Japão", 8], ["PH", "França", 7], ["Assis", "Espanha", 6],
                               ["Humberto", "Japão", 5], ["João Vilela", "Japão", 5], ["Lopes", "Holanda", 4], ["Pietro branco", "Argentina", 4],
                               ["Barros", "Espanha", 4], ["Bveia", "Holanda", 4], ["Chagas", "Alemanha", 4], ["Finha", "Portugal", 4],
                               ["Gatto", "Alemanha", 3], ["Luís pedro", "Brasil", 2], ["Henrique Suruagy", "Espanha", 2], ["Igor hasse", "Alemanha", 2],
                               ["Eugênio Luiz", "Brasil", 2], ["Taroba", "Japão", 2], ["Betinho", "Portugal", 2], ["Galego", "Inglaterra", 2],
                               ["Ronny", "Alemanha", 1], ["Marlon", "Brasil", 1], ["Filgs", "Brasil", 1], ["NANDO napu", "Argentina", 1],
                               ["Kadu", "Argentina", 1], ["Troço", "Inglaterra", 1], ["Griz", "Estados Unidos", 1], ["Caio Barbosa", "Brasil", 1],
                               ["Pietro Mendonça", "Portugal", 1], ["Dan black", "França", 1], ["Cauã", "Holanda", 1], ["Guila Fe", "Estados Unidos", 1],
                               ["Digo", "Holanda", 1], ["Kiko", "Espanha", 1], ["Pedao", "Portugal", 1], ["Lucas Suruagy", "Argentina", 1],
                               ["Ely", "França", 1], ["Soares", "França", 1], ["VT", "Espanha", 1], ["Normande", "Holanda", 1]],
                      assists=[["Taroba", "Japão", 6], ["Betinho", "Portugal", 5], ["PH", "França", 4], ["João Vilela", "Japão", 4],
                               ["Caio Valença", "França", 4], ["Caio vasco", "Espanha", 3], ["Bveia", "Holanda", 2], ["Soares", "França", 2],
                               ["Omena", "Holanda", 2], ["Barros", "Espanha", 2], ["Gatto", "Alemanha", 2], ["Borela", "Argentina", 2],
                               ["Eugênio Luiz", "Brasil", 2], ["Lopes", "Holanda", 1], ["VT", "Espanha", 1], ["Clovis", "Argentina", 1],
                               ["Ricardinho", "Holanda", 1], ["Hg Jamal", "Estados Unidos", 1], ["Filgs", "Brasil", 1], ["Edson Lins", "Portugal", 1],
                               ["Ruan", "Japão", 1], ["Luís pedro", "Brasil", 1], ["Facada", "Alemanha", 1], ["Humberto", "Japão", 1],
                               ["biel lyra", "França", 1], ["Pereira", "Alemanha", 1], ["Dan black", "França", 1], ["Teixeira", "Argentina", 1],
                               ["Griz", "Estados Unidos", 1], ["Igor hasse", "Alemanha", 1]],
                      source="Copa Fácil · Supercopa do Mundo",
                      coverage="completo")),
    dict(year=2026, number=7, name="Supercopa Racha", subtitle="Supercopa de Futsal 2026", champion_name="Carlos Barbosa", runner_up_name="Jaraguá",
         starts_at="2026-09-25T12:00:00-03:00", ends_at="2026-09-26T22:00:00-03:00", cover_url="historia/2026-futsal.jpg", cover_pos="50% 50%", status="encerrada",
         venue="Ginásio Arivaldo Maia",
         archive=dict(period="25–26 Set 2026", theme="Futsal",
                      summary="A sétima edição foi para a quadra: a Supercopa Arivaldo Maia de Futsal reuniu dez equipes em dois dias no Ginásio Arivaldo Maia, em 25 e 26 de setembro de 2026. O Carlos Barbosa, terceiro do Grupo A, eliminou Corinthians e Traipu no mata-mata e venceu o Jaraguá por 3 a 1 na final. Pedro Assis, do campeão, foi o artilheiro, com 8 gols; Juan, o melhor jogador; e Caio Rezende, também do Carlos Barbosa, o melhor goleiro.",
                      awards=[{"label": "Campeão", "name": "Carlos Barbosa"}, {"label": "Artilheiro", "name": "Pedro Assis", "detail": "8 gols"}, {"label": "Melhor jogador", "name": "Juan"},
                              {"label": "Melhor goleiro", "name": "Caio Rezende"}],
                      teams=["Jaraguá", "Magnus", "Carlos Barbosa", "Traipu", "Pato", "Cascavel", "Corinthians", "Joinville", "Atlântico", "Praia Clube"],
                      groups=[dict(name="Grupo A", **tbl(SHORT, [
                          ["Jaraguá", 9, 4, 3, 0, 1], ["Magnus", 7, 4, 2, 1, 1], ["Carlos Barbosa", 6, 4, 2, 0, 2], ["Traipu", 4, 4, 1, 1, 2],
                          ["Pato", 3, 4, 1, 0, 3]])),
                              dict(name="Grupo B", **tbl(SHORT, [
                          ["Cascavel", 9, 4, 3, 0, 1], ["Corinthians", 7, 4, 2, 1, 1], ["Joinville", 7, 4, 2, 1, 1], ["Atlântico", 6, 4, 2, 0, 2],
                          ["Praia Clube", 0, 4, 0, 0, 4]]))],
                      scorers=[["Pedro Assis", "Carlos Barbosa", 8], ["Madeiro", "Magnus", 7], ["Dr. Diogo Braga", "Carlos Barbosa", 7],
                               ["Vini França", "Jaraguá", 6], ["Ruan Mateus", "Jaraguá", 6], ["Guibe", "Cascavel", 5], ["Pedão", "Corinthians", 5],
                               ["Lucas Soares", "Atlântico", 4], ["Uchôa", "Corinthians", 4], ["Raul", "Traipu", 3], ["Carioca", "Traipu", 3],
                               ["Luiz Neguinho", "Jaraguá", 3], ["Delmiro", "Traipu", 3], ["Marlon", "Joinville", 3], ["Davi Casado", "Atlântico", 3],
                               ["Vitor dos Anjos", "Cascavel", 2], ["Piu", "Praia Clube", 2], ["Daniel Vinícius", "Magnus", 2], ["Pedro Teixeira", "Cascavel", 2],
                               ["Igor Hasse", "Magnus", 2], ["Denny", "Corinthians", 2], ["Juan Bassoa", "Joinville", 2], ["Ian Xavier", "Atlântico", 2],
                               ["André Duobeatz", "Jaraguá", 2], ["Betinho", "Praia Clube", 2],
                               ["Luiz Pedro", "Carlos Barbosa", 1], ["Kevin Macedo", "Joinville", 1], ["Tenório", "Pato", 1], ["Humberto", "Pato", 1],
                               ["Scala", "Cascavel", 1], ["Cabeça", "Jaraguá", 1], ["Daniel Lucena", "Pato", 1], ["Jatobá", "Joinville", 1],
                               ["Matheus da Mota", "Praia Clube", 1], ["Davi Vilela", "Corinthians", 1], ["Pedro Leão", "Cascavel", 1]],
                      assists=[["Ruan Mateus", "Jaraguá", 6], ["JV Herbas", "Jaraguá", 4], ["Griz", "Magnus", 4], ["Pedro Assis", "Carlos Barbosa", 3],
                               ["Uchôa", "Corinthians", 3], ["Ian Xavier", "Atlântico", 3], ["Dr. Diogo Braga", "Carlos Barbosa", 2],
                               ["Arthur Tavares", "Corinthians", 2], ["Coxinha", "Carlos Barbosa", 2], ["Yan Farias", "Pato", 2], ["Vini França", "Jaraguá", 2],
                               ["Miguel Almeida", "Traipu", 2], ["Davi Vilela", "Corinthians", 2],
                               ["Guibe", "Cascavel", 1], ["Pedro Leão", "Cascavel", 1], ["Humberto", "Pato", 1], ["Caio Rezende", "Carlos Barbosa", 1],
                               ["Piu", "Praia Clube", 1], ["Neto Cesmac", "Praia Clube", 1], ["Diniz", "Magnus", 1], ["Denny", "Corinthians", 1],
                               ["Raul", "Traipu", 1], ["Jatobá", "Joinville", 1], ["Marlon", "Joinville", 1], ["Taroba", "Corinthians", 1]],
                      final={"home": "Jaraguá", "away": "Carlos Barbosa", "score": "1 × 3"},
                      source="Copa Fácil · Supercopa Arivaldo Maia de Futsal 2026",
                      coverage="completo")),
]

SELECAO = {
    "title": "Seleção histórica",
    "subtitle": "Votação do público · julho de 2025",
    "players": [
        {"name": "Nando Baiano", "position": "Goleiro", "votes": 86, "total": 245, "pct": 35, "photo": "selecao/nando-baiano.jpg", "base": {"upTo": 4, "eds": 4, "T": 0},
         "lines": ["1 melhor goleiro", "4 participações", "Vice (Vasco)"]},
        {"name": "Taroba", "position": "Zagueiro", "votes": 91, "total": 188, "pct": 48, "photo": "selecao/taroba.jpg", "base": {"upTo": 4, "eds": 4, "T": 0},
         "lines": ["1 MVP", "4 participações", "1 vice (Holanda)"]},
        {"name": "Cabeça", "position": "Zagueiro", "votes": 115, "total": 262, "pct": 44, "photo": "selecao/cabeca.jpg", "base": {"upTo": 4, "eds": 4, "T": 1},
         "lines": ["1 título", "4 participações", "1 vice (Holanda)"]},
        {"name": "Gatto", "position": "Meio-campo", "votes": 71, "total": 163, "pct": 43, "photo": "selecao/gatto.jpg", "base": {"upTo": 4, "eds": 4, "G": 11, "T": 2},
         "lines": ["11 gols", "2 MVP", "2 títulos", "4 participações", "Vice (Vasco)"]},
        {"name": "Griz", "position": "Ponta esquerda", "votes": 102, "total": 181, "pct": 56, "photo": "selecao/griz.jpg", "base": {"upTo": 4, "eds": 4, "G": 12, "T": 0},
         "lines": ["12 gols", "1 artilharia", "4 participações", "Vice (Sport)"]},
        {"name": "Bernardo Sarmento", "position": "Ponta direita", "votes": 65, "total": 165, "pct": 39, "photo": "selecao/bernardo-sarmento.jpg", "base": {"upTo": 4, "eds": 3, "G": 6},
         "lines": ["6 gols", "3 participações"]},
        {"name": "Galego", "position": "Centroavante", "votes": 94, "total": 175, "pct": 54, "photo": "selecao/galego.jpg", "base": {"upTo": 4, "eds": 4, "G": 26, "T": 3},
         "lines": ["26 gols", "1 artilharia", "3 títulos (único)", "4 participações"]},
    ],
}

# Apelidos e grafias que viram um nome só no acervo (o Griz pode corrigir no painel).
ALIAS = {
    "Vini Griz": "Griz", "Vinicius Griz": "Griz", "Vinícius Griz": "Griz",
    "Assis": "Pedro Assis",
    "Borela": "Borella", "Lucca Borela": "Borella",
    "Diniz": "Matheus Diniz", "Mateus Diniz": "Matheus Diniz",
    "Gatto": "Arthur Gatto",
    "Caio Bentes": "Coxinha",
    "Galego Rodas": "Galego",
    "Grinch": "João Pedrinho",
    "Bebeto": "Caio Bebeto",
    "Lopes": "Caio Lopes",
    "Felipe Tenorio": "Felipe Tenório",
    "Igor hasse": "Igor Hasse",
    "Luís pedro": "Luís Pedro", "Luis pedro": "Luís Pedro", "Luiz Pedro": "Luís Pedro",
    "Uchoa": "Uchôa",
    "Pedao": "Pedão",
    "Caio vasco": "Caio Vasco",
    "biel lyra": "Biel Lyra",
    "André duobeatz": "André Duobeatz",
    "Homberto": "Humberto",
    "mateus Mota": "Matheus da Mota",
    "Caio sarmento": "Caio Sarmento",
    "Artur Chagas": "Arthur Chagas", "Chagas": "Arthur Chagas",
    "Kadu": "Kadu Bentes",
    "Eugênio Luiz": "Luiz Eugênio",
    "Pietro branco": "Pietro Branco",
    "Marcellus vovô": "Vovô Marcellus",
    "NANDO napu": "Nando Napu",
    "José victor": "José Victor",
    "Arthur villas": "Arthur Villas",
    "Ruan peixoto": "Ruan Peixoto",
    "Gui leahy": "Gui Leahy",
    "Dan black": "Dan Black",
    "Filgs": "Felipe Filgueira", "Filgueira": "Felipe Filgueira",
    "Omena": "Caio Omena",
    "Heitor": "Heitor Griz",
    "Normande": "João Normande",
    "Dos anjos": "Dos Anjos",
    "Rafael Leodino": "Leodino",
}


def q(v):
    if v is None: return "null"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (dict, list)): return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"


KO = {"Quartas de final", "Semifinal", "Final"}

# Escudos e bandeiras recortados das gravações e prints do Copa Fácil enviados pelo Griz (20/12/2026).
# Real Madrid, PSG e Dortmund usam os mesmos arquivos da edição atual.
A = "escudos/antigos/"
CRESTS = {
    "Real Madrid": "escudos/rma.png", "PSG": "escudos/psg.png", "Borussia Dortmund": "escudos/bvb.png",
    "Flamengo": A + "flamengo.png", "Inter Miami": A + "inter-miami.png", "Chelsea": A + "chelsea.png",
    "Atlético de Madrid": A + "atletico-de-madrid.png", "Palmeiras": A + "palmeiras.png",
    "Sport": A + "sport.png", "CSA": A + "csa.png", "Bahia": A + "bahia.png", "Santa Cruz": A + "santa-cruz.png",
    "CRB": A + "crb.png", "Vitória": A + "vitoria.png", "Ceará": A + "ceara.png",
    "França": A + "franca.png", "Japão": A + "japao.png", "Holanda": A + "holanda.png", "Brasil": A + "brasil.png",
    "Inglaterra": A + "inglaterra.png", "Espanha": A + "espanha.png", "Portugal": A + "portugal.png",
    "Alemanha": A + "alemanha.png", "Argentina": A + "argentina.png", "Estados Unidos": A + "estados-unidos.png",
    "Jaraguá": A + "jaragua.png", "Magnus": A + "magnus.png", "Carlos Barbosa": A + "carlos-barbosa.png",
    "Traipu": A + "traipu.png", "Pato": A + "pato.png", "Cascavel": A + "cascavel.png", "Corinthians": A + "corinthians.png",
    "Joinville": A + "joinville.png", "Atlântico": A + "atlantico.png", "Praia Clube": A + "praia-clube.png",
}


def attach_crests(e):
    a = e["archive"]
    names = set(a.get("teams") or []) | {e.get("champion_name"), e.get("runner_up_name")}
    for g in a.get("groups") or []:
        names |= {r["team"] for r in g["rows"]}
    for m in a.get("matches") or []:
        names |= {m["home"], m["away"]}
    c = {n: CRESTS[n] for n in names if n in CRESTS}
    if c:
        a["crests"] = c


def attach_matches(e):
    """Junta os jogos da edição, completa gols pró/contra da classificação e confere com a tabela publicada."""
    ms = MATCHES.get(e["number"])
    if not ms:
        return
    a = e["archive"]
    groups = a.get("groups") or []
    team_group = {r["team"]: g["name"] for g in groups for r in g["rows"]}
    for m in ms:
        if m["stage"] not in KO and "group" not in m and len(groups) > 1:
            gh, ga = team_group.get(m["home"]), team_group.get(m["away"])
            assert gh == ga, (m, gh, ga)
            m["group"] = gh.replace("Grupo ", "")
    stats = {}
    for m in ms:
        if m["stage"] in KO or m["hs"] is None:
            continue
        for t, gf, ga in ((m["home"], m["hs"], m["as"]), (m["away"], m["as"], m["hs"])):
            st = stats.setdefault(t, dict(J=0, V=0, E=0, D=0, GP=0, GC=0))
            st["J"] += 1; st["GP"] += gf; st["GC"] += ga
            st["V" if gf > ga else "E" if gf == ga else "D"] += 1
    for g in groups:
        for r in g["rows"]:
            st = stats[r["team"]]
            for k in ("J", "V", "E", "D"):
                assert r[k] == st[k], (e["number"], r["team"], k, r[k], st[k])
            assert r["P"] == 3 * st["V"] + st["E"], (e["number"], r["team"])
            for k in ("GP", "GC"):
                if k in r:
                    assert r[k] == st[k], (e["number"], r["team"], k, r[k], st[k])
                else:
                    r[k] = st[k]
            r["SG"] = r["GP"] - r["GC"]
        if "GP" not in g["cols"]:
            g["cols"] = g["cols"] + ["GP", "GC", "SG"]
    a["matches"] = ms
    a.pop("knockout", None)


COLS = ["year", "number", "name", "subtitle", "champion_name", "runner_up_name", "starts_at", "ends_at", "cover_url", "status", "venue", "archive"]

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "json":
        for e in EDITIONS:
            attach_matches(e)
            attach_crests(e)
        eds = [dict(e, id=f"ed-{e['number']}", is_current=False) for e in EDITIONS]
        print(json.dumps({"editions": eds, "selecao": SELECAO, "alias": ALIAS}, ensure_ascii=False, separators=(",", ":")))
        sys.exit()
    out = ["delete from editions where archive is not null and is_current = false;"]
    for e in EDITIONS:
        out.append(f"insert into editions ({', '.join(COLS)}) values ({', '.join(q(e.get(c)) for c in COLS)});")
    out.append(f"insert into settings (key, value) values ('selecao_historica', {q(SELECAO)}) on conflict (key) do update set value = excluded.value;")
    out.append(f"insert into settings (key, value) values ('acervo_alias', {q(ALIAS)}) on conflict (key) do update set value = excluded.value;")
    out.append("update editions set number = 8 where is_current;")
    print("\n".join(out))
