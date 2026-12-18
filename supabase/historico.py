# Gera o SQL do histórico (edições 2022-2026 e seleção histórica).
# Fonte: prints e gravações enviados pelo Griz em 18/12/2026 (site antigo, Copa Fácil e Instagram).
import json, sys

def tbl(cols, rows):
    return {"cols": cols, "rows": [dict(zip(["team"] + cols, r)) for r in rows]}

FULL = ["P", "J", "V", "E", "D", "GP", "GC", "SG"]
SHORT = ["P", "J", "V", "E", "D"]

EDITIONS = [
    dict(year=2022, number=1, name="Supercopa Racha", subtitle="Copa do Mundo 2022", champion_name="Brasil",
         cover_url="historia/2022.jpg", status="encerrada",
         archive=dict(period="Dez 2022", theme="Copa do Mundo",
                      awards=[{"label": "Campeão", "name": "Brasil"}],
                      pending="Artilheiro e melhor jogador ainda em confirmação no acervo.")),
    dict(year=2023, number=2, name="Supercopa Racha", subtitle="Champions League 2023", champion_name="Borussia Dortmund",
         cover_url="historia/2023.jpg", status="encerrada",
         archive=dict(period="Jun 2023", theme="Champions League",
                      awards=[{"label": "Campeão", "name": "Borussia Dortmund"}, {"label": "Artilheiro", "name": "Galego"},
                              {"label": "Melhor jogador", "name": "Gatto"}])),
    dict(year=2024, number=3, name="Supercopa Racha", subtitle="Brasileirão 2024", champion_name="Flamengo",
         cover_url="historia/2024-jan.jpg", status="encerrada",
         archive=dict(period="Jan 2024", theme="Brasileirão",
                      awards=[{"label": "Campeão", "name": "Flamengo"}, {"label": "Artilheiro", "name": "Coxinha"},
                              {"label": "Melhor jogador", "name": "Gatto"}])),
    dict(year=2024, number=4, name="Supercopa Racha", subtitle="Supernordestão 2024", champion_name="CSA",
         starts_at="2024-12-20T12:00:00-03:00", ends_at="2024-12-22T22:00:00-03:00", cover_url="historia/2024-dez.jpg", status="encerrada",
         archive=dict(period="20–22 Dez 2024", theme="Supernordestão",
                      champion_squad="Rommel, Galego Rodas, Kadu Bentes, Caio Bentes (Coxinha), Cabeça, Valentin, Ely, Lucca Borela, George",
                      awards=[{"label": "Campeão", "name": "CSA"}, {"label": "Artilheiro", "name": "Vini Griz", "detail": "7 gols"},
                              {"label": "Melhor jogador", "name": "Caio Lopes"}, {"label": "Melhor goleiro", "name": "Matheus Diniz"},
                              {"label": "Revelação", "name": "Cabeça"}, {"label": "Troféu Hans", "name": "Arthur Gatto"}],
                      groups=[dict(name="1ª fase", **tbl(SHORT, [
                          ["Sport", 16, 6, 5, 1, 0], ["CSA", 12, 6, 3, 3, 0], ["Bahia", 10, 6, 3, 1, 2], ["Santa Cruz", 8, 6, 2, 2, 2],
                          ["CRB", 5, 6, 1, 2, 3], ["Vitória", 4, 6, 1, 1, 4], ["Ceará", 2, 6, 0, 2, 4]]))],
                      scorers=[["Griz", "Sport", 7], ["Borela", "CSA", 5], ["Jow", "Vitória", 4], ["Betinho", "CRB", 4],
                               ["Coxinha", "CSA", 3], ["Casado", "Bahia", 3], ["Nando", "CRB", 3], ["Cabeça Coc", "Bahia", 3],
                               ["Galego", "CSA", 3], ["Uchoa", "Santa Cruz", 3], ["Caio Lopes", "Sport", 3]],
                      assists=[["Márcio Neto", "Sport", 5], ["Galego", "CSA", 2], ["Caio Lopes", "Sport", 1], ["José Victor", "Santa Cruz", 1],
                               ["Casado", "Bahia", 1], ["Lucas Suruagy", "Sport", 1], ["Henrique Suruagy", "Sport", 1], ["Borela", "CSA", 1],
                               ["Matheus Diniz", "Sport", 1], ["Gui Sampaio", "CRB", 1], ["Pedro Telles", "Bahia", 1], ["Negueba", "Santa Cruz", 1]],
                      source="Copa Fácil · Supernordestão 2024")),
    dict(year=2025, number=5, name="Supercopa Racha", subtitle="Supermundial 2025", champion_name="Real Madrid",
         starts_at="2025-07-19T12:00:00-03:00", ends_at="2025-07-20T22:00:00-03:00", cover_url="historia/2025.jpg", status="encerrada",
         archive=dict(period="19–20 Jul 2025", theme="Supermundial",
                      awards=[{"label": "Campeão", "name": "Real Madrid"}, {"label": "Artilheiro", "name": "Pedro Assis", "detail": "4 gols"},
                              {"label": "Melhor jogador", "name": "Matheus Diniz"}, {"label": "Melhor da final", "name": "Kadu Bentes"},
                              {"label": "Melhor goleiro", "name": "Felipe Tenório"}, {"label": "Revelação", "name": "Felipe Auto"}],
                      groups=[dict(name="1ª fase", **tbl(SHORT, [
                          ["Real Madrid", 10, 4, 3, 1, 0], ["PSG", 9, 4, 3, 0, 1], ["Flamengo", 6, 4, 2, 0, 2], ["Inter Miami", 6, 4, 2, 0, 2],
                          ["Borussia Dortmund", 5, 4, 1, 2, 1], ["Chelsea", 4, 4, 1, 1, 2], ["Atlético de Madrid", 3, 4, 1, 0, 3],
                          ["Palmeiras", 2, 4, 0, 2, 2]]))],
                      knockout=[{"label": "Semifinal 1", "home": "PSG", "away": "Real Madrid", "score": "2 × 2"},
                                {"label": "Semifinal 2", "home": "Flamengo", "away": "Inter Miami", "score": "1 × 1"}],
                      final_note="Placar da final em confirmação.",
                      source="Copa Fácil · Supermundial Supercopa")),
    dict(year=2026, number=6, name="Supercopa Racha", subtitle="Supercopa do Mundo 2026", champion_name="França", runner_up_name="Japão",
         starts_at="2026-01-10T12:00:00-03:00", ends_at="2026-01-11T22:00:00-03:00", cover_url="historia/2026.jpg", status="encerrada",
         archive=dict(period="10–11 Jan 2026", theme="Copa do Mundo",
                      final={"home": "França", "away": "Japão", "score": "6 × 4"},
                      awards=[{"label": "Campeão", "name": "França"}, {"label": "Artilheiro", "name": "Caio Valença", "detail": "10 gols"},
                              {"label": "Melhor jogador", "name": "PH"}],
                      groups=[dict(name="Grupo A", **tbl(FULL, [
                          ["França", 9, 4, 3, 0, 1, 8, 6, 2], ["Japão", 7, 4, 2, 1, 1, 7, 7, 0], ["Holanda", 5, 4, 1, 2, 1, 7, 5, 2],
                          ["Brasil", 4, 4, 1, 1, 2, 5, 5, 0], ["Inglaterra", 3, 4, 1, 0, 3, 3, 7, -4]])),
                              dict(name="Grupo B", **tbl(FULL, [
                          ["Espanha", 9, 4, 3, 0, 1, 6, 6, 0], ["Portugal", 7, 4, 2, 1, 1, 9, 6, 3], ["Alemanha", 7, 4, 2, 1, 1, 7, 6, 1],
                          ["Argentina", 4, 4, 1, 1, 2, 6, 5, 1], ["Estados Unidos", 1, 4, 0, 1, 3, 2, 7, -5]]))],
                      scorers=[["Caio Valença", "França", 10], ["Luzin", "Japão", 8], ["PH", "França", 7], ["Assis", "Espanha", 6],
                               ["Humberto", "Japão", 5], ["João Vilela", "Japão", 5], ["Pietro Branco", "Argentina", 4],
                               ["Chagas", "Alemanha", 4], ["Finha", "Portugal", 4], ["Barros", "Espanha", 4]],
                      assists=[["Taroba", "Japão", 6], ["Betinho", "Portugal", 5], ["Caio Valença", "França", 4], ["PH", "França", 4],
                               ["João Vilela", "Japão", 4], ["Caio Vasco", "Espanha", 3], ["Borela", "Argentina", 2], ["Eugênio Luiz", "Brasil", 2]],
                      source="Copa Fácil · Supercopa do Mundo")),
]

SELECAO = {
    "title": "Seleção histórica",
    "subtitle": "Votação do público · julho de 2025",
    "players": [
        {"name": "Taroba", "position": "Zagueiro", "votes": 91, "total": 188, "pct": 48, "photo": "selecao/taroba.jpg",
         "lines": ["1 MVP", "4 participações", "1 vice (Holanda)"]},
        {"name": "Cabeça", "position": "Zagueiro", "votes": 115, "total": 262, "pct": 44, "photo": "selecao/cabeca.jpg",
         "lines": ["1 título", "4 participações", "1 vice (Holanda)"]},
        {"name": "Gatto", "position": "Meio-campo", "votes": 71, "total": 163, "pct": 43, "photo": "selecao/gatto.jpg",
         "lines": ["11 gols", "2 MVP", "2 títulos", "4 participações", "Vice (Vasco)"]},
        {"name": "Griz", "position": "Ponta esquerda", "votes": 102, "total": 181, "pct": 56, "photo": "selecao/griz.jpg",
         "lines": ["12 gols", "1 artilharia", "4 participações", "Vice (Sport)"]},
        {"name": "Galego", "position": "Centroavante", "votes": 94, "total": 175, "pct": 54, "photo": "selecao/galego.jpg",
         "lines": ["26 gols", "1 artilharia", "3 títulos (único)", "4 participações"]},
    ],
}

def q(v):
    if v is None: return "null"
    if isinstance(v, (dict, list)): return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"

if __name__ == "__main__":
    out = []
    for e in EDITIONS:
        cols = ["year", "number", "name", "subtitle", "champion_name", "runner_up_name", "starts_at", "ends_at", "cover_url", "status", "archive"]
        vals = [q(e.get(c)) for c in cols]
        out.append(f"insert into editions ({', '.join(cols)}) values ({', '.join(vals)});")
    out.append(f"insert into settings (key, value) values ('selecao_historica', {q(SELECAO)}) on conflict (key) do update set value = excluded.value;")
    out.append("update editions set number = 7 where year = 2027;")
    for k in ["RMA", "BAY", "BAR", "BVB", "MIL", "LIV", "PSG", "MCI"]:
        out.append(f"update teams set crest_url = 'escudos/{k.lower()}.png' where short_name = '{k}';")
    if len(sys.argv) > 1 and sys.argv[1] == "json":
        print(json.dumps({"editions": EDITIONS, "selecao": SELECAO}, ensure_ascii=False))
    else:
        print("\n".join(out))
