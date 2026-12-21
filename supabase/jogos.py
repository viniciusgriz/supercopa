# Jogos das edições antigas, transcritos das gravações e prints do Copa Fácil enviados pelo Griz em 20/12/2026.
# Cada jogo: fase, data, hora, mandante, gols, gols, visitante e, quando o Copa Fácil registrou, os lances.
# Lances: G = gol (n = quantos, ast = assistência), Y = cartão amarelo, R = cartão vermelho; lado h (mandante) ou a (visitante).


def G(side, player, n=1, ast=None):
    d = {"t": "gol", "side": side, "p": player, "n": n}
    if ast:
        d["ast"] = ast
    return d


def Y(side, player):
    return {"t": "amarelo", "side": side, "p": player}


def R(side, player):
    return {"t": "vermelho", "side": side, "p": player}


def M(stage, date, time, home, hs, as_, away, ev=None, **kw):
    m = {"stage": stage, "date": date, "time": time, "home": home, "away": away, "hs": hs, "as": as_}
    if ev is not None:
        m["events"] = ev
    m.update(kw)
    return m


D20, D22 = "2024-12-20", "2024-12-22"
SN = [
    # 1ª rodada (no Copa Fácil aparece "20 de nov.", erro de digitação: a edição foi de 20 a 22 de dezembro)
    M("1ª rodada", D20, "13:00", "CRB", 1, 1, "CSA", [G("h", "Betinho"), G("a", "Galego")]),
    M("1ª rodada", D20, "13:30", "Ceará", 1, 1, "Bahia", [G("h", "Marcellus vovô"), G("a", "Cabeça Coc")]),
    M("1ª rodada", D20, "14:00", "Santa Cruz", 0, 1, "Sport", [G("a", "Griz"), Y("h", "José victor")]),
    M("2ª rodada", D20, "14:30", "CSA", 2, 1, "Ceará", [G("h", "Coxinha", 2), G("a", "Daniel Lucena")]),
    M("2ª rodada", D20, "15:00", "Sport", 4, 1, "CRB", [G("h", "Lucas Suruagy"), G("h", "Griz", 2), G("h", "Omena"), G("a", "Taser")]),
    M("2ª rodada", D20, "15:30", "Bahia", 1, 0, "Vitória", [G("h", "Casado", ast="Pedro Telles")]),
    M("3ª rodada", D20, "16:00", "CSA", 1, 1, "Sport", [G("h", "Borela", ast="Galego"), G("a", "Caio Lopes", ast="Márcio Neto"), Y("a", "Lucas Suruagy")]),
    M("3ª rodada", D20, "16:30", "Bahia", 1, 0, "Santa Cruz", [G("h", "Taroba"), R("h", "Vitão")]),
    M("3ª rodada", D20, "17:00", "Ceará", 2, 4, "Vitória", [G("h", "Caio sarmento"), G("h", "Caio Vasco"), G("a", "Bernardo"), G("a", "Troço"), G("a", "Jow", 2),
                                                             Y("a", "Pietro"), R("h", "Marcellus vovô")]),
    M("4ª rodada", D20, "17:30", "Santa Cruz", 3, 1, "CRB", [G("h", "Negueba"), G("h", "Glaube"), G("h", "Uchoa"), G("a", "Teixeira"), R("h", "Gatto"), R("a", "Betinho")]),
    M("4ª rodada", D20, "18:00", "Sport", 3, 0, "Ceará", [], note="O Copa Fácil não registrou os autores dos gols."),
    M("4ª rodada", D20, "18:30", "Vitória", 1, 1, "CRB", [G("h", "Jow"), G("a", "Nando", ast="Gui Sampaio"), Y("a", "Nando")]),
    M("5ª rodada", D22, "13:00", "CSA", 2, 2, "Santa Cruz"),
    M("5ª rodada", D22, "13:30", "CRB", 0, 5, "Bahia"),
    M("5ª rodada", D22, "14:00", "Vitória", 0, 2, "Sport"),
    M("6ª rodada", D22, "14:30", "Ceará", 0, 0, "Santa Cruz"),
    M("6ª rodada", D22, "15:00", "CSA", 1, 0, "Vitória"),
    M("6ª rodada", D22, "15:30", "Bahia", 1, 2, "Sport"),
    M("7ª rodada", D22, "16:00", "Santa Cruz", 4, 1, "Vitória"),
    M("7ª rodada", D22, "16:30", "Ceará", 1, 4, "CRB"),
    M("7ª rodada", D22, None, "CSA", 3, 2, "Bahia"),
    M("Quartas de final", D22, "18:30", "CRB", 2, 1, "Santa Cruz", label="4º × 5º"),
    M("Quartas de final", D22, None, "Vitória", 1, 1, "Bahia", label="3º × 6º", pens=[4, 3]),
    M("Semifinal", D22, "19:30", "Sport", 6, 0, "CRB", [G("h", "Márcio Neto", ast="Matheus Diniz"), G("h", "Griz", 1, ast="Márcio Neto"), G("h", "Griz", 3), G("h", "Caio Lopes"),
                                                       R("h", "Lucas Suruagy"), R("a", "Ruan"), Y("a", "Taser"), Y("a", "Nando")]),
    M("Semifinal", D22, "20:00", "CSA", 2, 1, "Vitória"),
    M("Final", D22, "21:00", "Sport", 0, 1, "CSA"),
]

S19, S20 = "2025-07-19", "2025-07-20"
SM = [
    M("1ª rodada", S19, None, "Palmeiras", 1, 1, "Borussia Dortmund"),
    M("1ª rodada", S19, "14:30", "Atlético de Madrid", 1, 2, "Inter Miami"),
    M("1ª rodada", S19, "15:00", "Real Madrid", 2, 1, "Chelsea"),
    M("1ª rodada", S19, "15:30", "PSG", 1, 0, "Flamengo"),
    M("2ª rodada", S19, "16:00", "Palmeiras", 1, 4, "Atlético de Madrid"),
    M("2ª rodada", S19, "16:30", "Inter Miami", 3, 2, "Chelsea"),
    M("2ª rodada", S19, "17:00", "Real Madrid", 4, 2, "Flamengo"),
    M("2ª rodada", S19, "17:30", "Borussia Dortmund", 0, 2, "PSG"),
    M("3ª rodada", S19, None, "Palmeiras", 1, 1, "Chelsea"),
    M("3ª rodada", S19, "18:30", "Inter Miami", 0, 1, "Flamengo"),
    M("3ª rodada", S19, "19:00", "Real Madrid", 1, 1, "Borussia Dortmund"),
    M("3ª rodada", S20, "14:00", "PSG", 3, 0, "Atlético de Madrid"),
    M("4ª rodada", S20, "14:30", "Palmeiras", 0, 2, "Flamengo"),
    M("4ª rodada", S20, "15:00", "Borussia Dortmund", 1, 0, "Inter Miami"),
    M("4ª rodada", S20, "15:30", "PSG", 1, 2, "Chelsea"),
    M("4ª rodada", S20, "16:00", "Atlético de Madrid", 1, 4, "Real Madrid"),
    M("Quartas de final", S20, "16:30", "PSG", 1, 1, "Atlético de Madrid", label="2º × 7º", winner="PSG"),
    M("Quartas de final", S20, "17:02", "Flamengo", 0, 0, "Chelsea", label="3º × 6º", winner="Flamengo"),
    M("Quartas de final", S20, "17:34", "Inter Miami", 3, 0, "Borussia Dortmund", label="4º × 5º"),
    M("Semifinal", S20, "18:04", "PSG", 2, 2, "Real Madrid", winner="Real Madrid"),
    M("Semifinal", S20, "18:36", "Flamengo", 1, 1, "Inter Miami", winner="Inter Miami"),
    # O Copa Fácil tinha o PSG na final; o Griz corrigiu para Real Madrid em 20/12/2026 (placar 2 × 0).
    M("Final", S20, "19:15", "Real Madrid", 2, 0, "Inter Miami"),
]

W10, W11 = "2026-01-10", "2026-01-11"
CM = [
    M("1ª rodada", W10, "14:00", "Estados Unidos", 0, 1, "Alemanha", group="B", label="Jogo de abertura"),
    M("1ª rodada", W10, "14:20", "França", 1, 0, "Inglaterra", group="A"),
    M("1ª rodada", W10, "14:40", "Espanha", 1, 4, "Portugal", group="B"),
    M("1ª rodada", W10, "15:00", "Japão", 1, 1, "Holanda", group="A"),
    M("1ª rodada", W10, "15:20", "Argentina", 3, 0, "Portugal", group="B"),
    M("2ª rodada", W10, "15:40", "Brasil", 2, 0, "Inglaterra", group="A"),
    M("2ª rodada", W10, "16:00", "Espanha", 2, 1, "Estados Unidos", group="B"),
    M("2ª rodada", W10, "16:20", "França", 2, 3, "Japão", group="A"),
    M("2ª rodada", W10, "16:40", "Argentina", 2, 3, "Alemanha", group="B"),
    M("3ª rodada", W10, "17:00", "Brasil", 1, 1, "Holanda", group="A"),
    M("3ª rodada", W10, "17:20", "Portugal", 3, 0, "Estados Unidos", group="B"),
    M("3ª rodada", W10, "17:40", "Inglaterra", 3, 1, "Japão", group="A"),
    M("3ª rodada", W10, "18:00", "Alemanha", 1, 2, "Espanha", group="B"),
    M("4ª rodada", W10, "18:20", "Holanda", 2, 3, "França", group="A"),
    M("4ª rodada", W11, "14:00", "Argentina", 1, 1, "Estados Unidos", group="B"),
    M("4ª rodada", W11, "14:20", "Brasil", 1, 2, "Japão", group="A"),
    M("4ª rodada", W11, "14:40", "Alemanha", 2, 2, "Portugal", group="B"),
    M("5ª rodada", W11, "15:00", "Holanda", 3, 0, "Inglaterra", group="A"),
    M("5ª rodada", W11, "15:20", "Argentina", 0, 1, "Espanha", group="B"),
    M("5ª rodada", W11, "15:40", "Brasil", 1, 2, "França", group="A"),
    M("Quartas de final", W11, "16:15", "França", 4, 1, "Argentina", label="Quartas 1"),
    M("Quartas de final", W11, "16:35", "Portugal", 0, 3, "Holanda", label="Quartas 2"),
    M("Quartas de final", W11, "16:55", "Espanha", 5, 2, "Brasil", label="Quartas 3"),
    M("Quartas de final", W11, None, "Japão", None, None, "Alemanha", label="Quartas 4", winner="Japão", note="Placar não aparece na gravação."),
    M("Semifinal", W11, "17:40", "França", 3, 2, "Holanda"),
    M("Semifinal", W11, "18:00", "Espanha", 3, 5, "Japão"),
    M("Final", W11, "18:40", "França", 6, 4, "Japão"),
]

F25, F26 = "2026-09-25", "2026-09-26"
FU = [
    M("Fase de grupos", F25, "18:00", "Traipu", 2, 2, "Magnus"),
    M("Fase de grupos", F25, "18:25", "Jaraguá", 4, 1, "Carlos Barbosa"),
    M("Fase de grupos", F25, "18:50", "Atlântico", 0, 2, "Cascavel"),
    M("Fase de grupos", F25, "19:15", "Praia Clube", 3, 7, "Corinthians"),
    M("Fase de grupos", F25, "19:40", "Pato", 0, 1, "Carlos Barbosa"),
    M("Fase de grupos", F25, "20:05", "Magnus", 3, 1, "Jaraguá"),
    M("Fase de grupos", F25, "20:30", "Praia Clube", 1, 2, "Joinville"),
    M("Fase de grupos", F25, "20:55", "Traipu", 2, 0, "Pato"),
    M("Fase de grupos", F25, "21:20", "Magnus", 6, 1, "Carlos Barbosa"),
    M("Fase de grupos", F25, "21:45", "Corinthians", 1, 1, "Joinville"),
    M("Fase de grupos", F26, "14:00", "Praia Clube", 1, 4, "Atlântico"),
    M("Fase de grupos", F26, "14:25", "Traipu", 0, 4, "Jaraguá"),
    M("Fase de grupos", F26, "14:50", "Corinthians", 1, 3, "Cascavel"),
    M("Fase de grupos", F26, "15:15", "Atlântico", 2, 0, "Joinville"),
    M("Fase de grupos", F26, None, "Traipu", 2, 6, "Carlos Barbosa"),
    M("Fase de grupos", F26, "16:05", "Magnus", 0, 1, "Pato"),
    M("Fase de grupos", F26, "16:30", "Praia Clube", 0, 4, "Cascavel"),
    M("Fase de grupos", F26, "16:55", "Atlântico", 2, 3, "Corinthians"),
    M("Fase de grupos", F26, "17:20", "Pato", 2, 4, "Jaraguá"),
    M("Fase de grupos", F26, "17:45", "Joinville", 3, 1, "Cascavel"),
    M("Quartas de final", F26, "18:20", "Jaraguá", 1, 1, "Atlântico", label="1º A × 4º B", winner="Jaraguá"),
    M("Quartas de final", F26, "18:45", "Magnus", 0, 1, "Joinville", label="2º A × 3º B"),
    M("Quartas de final", F26, "19:10", "Cascavel", 2, 2, "Traipu", label="1º B × 4º A", winner="Traipu"),
    M("Quartas de final", F26, "19:35", "Corinthians", 0, 0, "Carlos Barbosa", label="2º B × 3º A", winner="Carlos Barbosa"),
    M("Semifinal", F26, "20:20", "Jaraguá", 3, 0, "Joinville"),
    M("Semifinal", F26, "20:50", "Traipu", 2, 4, "Carlos Barbosa"),
    M("Final", F26, "21:40", "Jaraguá", 1, 3, "Carlos Barbosa"),
]

MATCHES = {4: SN, 5: SM, 6: CM, 7: FU}
