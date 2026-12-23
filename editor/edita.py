#!/usr/bin/env python3
"""Edição dos jogos da Supercopa: placar com relógio, aviso de gol, replay, abertura, encerramento e cortes verticais.

  python3 edita.py jogo.json saida/

jogo.json (exemplo completo em exemplo.json):
  casa / fora      nome, sigla, cor, escudo (arquivo)
  fase             "Fase de classificação, rodada 1"
  minutos          duração de cada tempo (10)
  partes           na ordem: arquivo, periodo (1 ou 2), relogio = segundo do jogo quando o arquivo começa
                   (negativo se a gravação começou antes do apito); fim = segundo do ARQUIVO em que o juiz apitou o fim (opcional)
  lances           periodo, seg (segundo do jogo no painel), tipo ("gol" ou "gol_contra"), lado que ganha o gol ("casa"/"fora"),
                   nome, assist, rosto (arquivo, opcional), no_video (segundo exato no arquivo da parte, se conferido no olho),
                   foco (0 a 1: onde fica o gol na largura da imagem, para o corte vertical; 0.5 = meio)
  apresenta        logo de quem apresenta os jogos (abertura e encerramento), opcional
  trechos          no lugar de "partes", monta os MELHORES MOMENTOS. Lista na ordem do jogo, cada um com: arquivo, periodo, no_video (segundo do
                   arquivo em que a bola entra ou o lance acontece), seg (segundo do jogo, opcional: sem ele o placar sai sem relógio), ini e fim
                   (corte do arquivo, opcionais), gol = {lado, nome, assist, tipo, foco} se foi gol, placar = [casa, fora] antes do lance
                   (só se algum gol anterior ficou de fora). placar_final = [casa, fora] se faltar gol nos trechos.
  patrocinadores   lista de logos que se revezam no canto de baixo do vídeo, 10 segundos cada, opcional
"""
import json, math, os, subprocess, sys, tempfile
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(AQUI, '..', 'public', 'logo.png')
LINHA = os.path.join(AQUI, 'escudos', 'logo-linha.png')
NOITE, ROYAL, ELETRICO, VIOLETA, PRATA = (7, 11, 36), (16, 38, 93), (66, 56, 209), (169, 156, 255), (197, 206, 221)
REACAO = 3.0          # quem lança aperta o botão uns segundos depois da bola entrar
CARD = 6.0            # quanto o aviso de gol fica na tela
ANTES, DEPOIS, LENTO = 5.5, 0.8, 2.0   # janela do replay e câmera lenta
ESPERA = 5.0          # comemoração antes do replay
Q = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-video_track_timescale', '90000']
A = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']


def run(args):
    r = subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', *map(str, args)], capture_output=True, text=True)
    if r.returncode: sys.exit('ffmpeg: ' + r.stderr[-1500:])


def probe(f):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], capture_output=True, text=True).stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    n, d = map(int, v['avg_frame_rate'].split('/'))
    w, h = v['width'], v['height']
    rot = next((abs(int(x.get('rotation', 0))) for x in v.get('side_data_list', []) if 'rotation' in x), 0)
    if rot in (90, 270): w, h = h, w
    return dict(w=w, h=h, hdr=v.get('color_transfer') in ('arib-std-b67', 'smpte2084'), fps=n / d if d else 30, dur=float(j['format']['duration']), audio=any(s['codec_type'] == 'audio' for s in j['streams']))


def trata(v, lento=False):
    """Filtros de entrada conforme o celular: iPhone em HDR sai lavado sem converter a cor; e quem grava a 30 quadros
    precisa de quadros intermediários para a câmera lenta não engasgar."""
    f = 'zscale=t=linear:npl=203,format=gbrpf32le,tonemap=mobius:desat=0,zscale=p=bt709:t=bt709:m=bt709:r=tv,format=yuv420p,' if v['hdr'] else ''
    return f + ('minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:vsbmc=1,' if lento and v['fps'] < 45 else '')


@lru_cache(None)
def fonte(px, peso=900, ital=False):
    f = ImageFont.truetype(os.path.join(AQUI, 'fontes', 'Montserrat-Italic.ttf' if ital else 'Montserrat.ttf'), max(6, round(px)))
    f.set_variation_by_axes([peso]); return f


def cor(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def larg(t, f): return f.getlength(t)
def texto(d, x, cy, t, f, fill, anchor='lm'): d.text((x, cy), t, font=f, fill=fill, anchor=anchor)


@lru_cache(None)
def figura(path, box):
    im = Image.open(path).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb) if bb else im
    k = box / max(im.size); return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def cola(base, im, cx, cy): base.alpha_composite(im, (round(cx - im.width / 2), round(cy - im.height / 2)))


def rosto(path, d):
    im = Image.open(path).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
    k = d / min(im.width, im.height) * 1.0; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (d * 2, d * 2), ROYAL + (255,)).resize((d, d)); c.alpha_composite(im.crop(((im.width - d) // 2, 0, (im.width - d) // 2 + d, d)))
    m = Image.new('L', (d * 3, d * 3), 0); ImageDraw.Draw(m).ellipse((0, 0, d * 3 - 1, d * 3 - 1), fill=255); c.putalpha(m.resize((d, d), Image.LANCZOS)); return c


def cartao(w, h, r, fill=NOITE):
    m = Image.new('L', (w * 3, h * 3), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 3 - 1, h * 3 - 1), r * 3, fill=255)
    im = Image.new('RGBA', (w, h), fill + (255,)); return im, m.resize((w, h), Image.LANCZOS)


def placar(j, gh, ga, periodo, relogio, s):
    u = 33 * s; h = round(76 * s); fS, fP, fR = fonte(u), fonte(u * 1.18), fonte(u * .86, 800)
    esc = round(u * 1.5); cx = {}
    pg = u * .55; wSig = max(larg(j['casa']['sigla'], fS), larg(j['fora']['sigla'], fS), u * 2.1)
    wNum = max(larg('0', fP), larg(str(gh), fP), larg(str(ga), fP)); wMeio = wNum * 2 + u * 2.2
    rel = [periodo, relogio] if relogio else [periodo]
    wRel = max(sum(larg(x, fR) for x in rel) + u * (1.9 if relogio else 1.4), u * 6.2)
    lado = u * .3 + u * .45 + esc + u * .4 + wSig + u * .5
    W = round(lado * 2 + wMeio + wRel); im, m = cartao(W, h, round(12 * s)); d = ImageDraw.Draw(im); cy = h / 2
    x = 0; d.rectangle((0, 0, u * .3, h), fill=cor(j['casa']['cor'])); x = u * .75
    cola(im, figura(j['casa']['escudo'], esc), x + esc / 2, cy); x += esc + u * .4; texto(d, x, cy, j['casa']['sigla'], fS, 'white')
    x = lado; d.rectangle((x, 0, x + wMeio, h), fill=ELETRICO)
    texto(d, x + u * .55 + wNum / 2, cy, str(gh), fP, 'white', 'mm'); texto(d, x + wMeio / 2, cy, '-', fonte(u, 700), (190, 185, 245), 'mm'); texto(d, x + wMeio - u * .55 - wNum / 2, cy, str(ga), fP, 'white', 'mm')
    x += wMeio + u * .5; texto(d, x, cy, j['fora']['sigla'], fS, 'white'); x += wSig + u * .4
    cola(im, figura(j['fora']['escudo'], esc), x + esc / 2, cy)
    x = lado * 2 + wMeio; d.rectangle((x - u * .3, 0, x, h), fill=cor(j['fora']['cor'])); d.rectangle((x, 0, W, h), fill=PRATA)
    if relogio:
        texto(d, x + u * .7, cy, periodo, fR, (75, 86, 125)); texto(d, x + u * .7 + larg(periodo, fR) + u * .5, cy, relogio, fR, (10, 15, 46))
    else: texto(d, x + (W - x) / 2, cy, periodo, fR, (10, 15, 46), 'mm')
    im.putalpha(m)
    sb = round(14 * s); out = Image.new('RGBA', (W + 2 * sb, h + 2 * sb + round(34 * s)), (0, 0, 0, 0))
    out.alpha_composite(sombra(im, sb), (0, 0)); out.alpha_composite(im, (sb, sb))
    d = ImageDraw.Draw(out); f = fonte(23 * s, 700); y = sb + h + 22 * s
    for dx, dy in ((0, 2), (2, 0), (-2, 0), (0, -2)): d.text((sb + dx * s, y + dy * s), j['fase'], font=f, fill=(0, 0, 0, 130), anchor='lm')
    d.text((sb, y), j['fase'], font=f, fill='white', anchor='lm'); return out


def sombra(im, sb):
    o = Image.new('RGBA', (im.width + 2 * sb, im.height + 2 * sb), (0, 0, 0, 0)); a = Image.new('L', o.size, 0); a.paste(im.getchannel('A').point(lambda v: v * .5), (sb, sb + sb // 4))
    o.putalpha(a.filter(ImageFilter.GaussianBlur(sb / 2))); return o


def aviso(j, l, s):
    t = j[l['lado']]; h = round(150 * s); fN, fG, fA = fonte(58 * s), fonte(36 * s, 900, True), fonte(27 * s, 600)
    nome = (l.get('nome') or t['nome']).upper(); tit = 'GOL CONTRA' if l['tipo'] == 'gol_contra' else 'GOL'
    ass = f"Assistência: {l['assist']}" if l.get('assist') else ''
    r = l.get('rosto') and os.path.exists(l['rosto']); dr = round(108 * s)
    x0 = round(146 * s); xt = x0 + (round(24 * s) + dr if r else 0) + round(26 * s)
    W = round(xt + max(larg(nome, fN), larg(tit, fG), larg(ass, fA)) + 48 * s); im, m = cartao(W, h, round(16 * s)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, x0, h), fill=cor(t['cor'])); cola(im, figura(t['escudo'], round(100 * s)), x0 / 2, h / 2)
    if r: im.alpha_composite(rosto(l['rosto'], dr), (x0 + round(24 * s), (h - dr) // 2))
    ys = (.24, .55, .84) if ass else (.32, .67, 0)
    texto(d, xt, h * ys[0], tit, fG, VIOLETA); texto(d, xt, h * ys[1], nome, fN, 'white')
    if ass: texto(d, xt, h * ys[2], ass, fA, (205, 210, 228))
    im.putalpha(m); sb = round(18 * s); o = sombra(im, sb); o.alpha_composite(im, (sb, sb)); return o


def selo(txt, s):
    f = fonte(34 * s, 900, True); w = round(larg(txt, f) + 48 * s); im, m = cartao(w, round(58 * s), round(10 * s), ELETRICO); texto(ImageDraw.Draw(im), w / 2, 29 * s, txt, f, 'white', 'mm'); im.putalpha(m); return im


def faixa(W, H):
    """Faixa inclinada com a logo que passa na entrada e na saída do replay."""
    w = round(W * 1.5); k = round(H * .35); im = Image.new('RGBA', (w, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(k, 0), (w, 0), (w - k, H), (0, H)], fill=ELETRICO + (255,)); d.polygon([(k + W * .05, 0), (w - W * .05, 0), (w - k - W * .05, H), (W * .05, H)], fill=NOITE + (255,))
    cola(im, figura(LOGO, round(H * .42)), w / 2, H / 2); return im


def placa(path, alt, s, larg_max=300):
    """Logo de patrocinador sobre plaquinha branca, para aparecer bem em qualquer fundo."""
    im = Image.open(path).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb) if bb else im
    k = min(alt * s / im.height, larg_max * s / im.width); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    pw, ph = im.width + round(44 * s), round((alt + 32) * s); c, m = cartao(pw, ph, round(12 * s), (255, 255, 255)); cola(c, im, pw / 2, ph / 2); c.putalpha(m); return c


def fundo(W, H):
    im = Image.new('RGB', (W // 8, H // 8), NOITE); d = ImageDraw.Draw(im); a, b = im.size
    d.ellipse((-a * .3, b * .35, a * .55, b * 1.5), fill=(38, 34, 130)); d.ellipse((a * .55, -b * .5, a * 1.3, b * .6), fill=(24, 48, 120))
    return im.filter(ImageFilter.GaussianBlur(a * .13)).resize((W, H), Image.BICUBIC).convert('RGBA')


def ajusta(t, w, px, peso=900, ital=False):
    while larg(t, fonte(px, peso, ital)) > w: px *= .95
    return fonte(px, peso, ital)


def abertura(j, W, H, placar_final=None, gols=()):
    s = H / 1080; im = fundo(W, H); d = ImageDraw.Draw(im); cola(im, figura(LOGO, round(150 * s)), W / 2, 130 * s)
    cy = (430 if placar_final else 520) * s
    for lado, cx in (('casa', W * .24), ('fora', W * .76)):
        t = j[lado]; cola(im, figura(t['escudo'], round(300 * s)), cx, cy); texto(d, cx, cy + 215 * s, t['nome'], ajusta(t['nome'], W * .42, 58 * s), 'white', 'mm')
        if placar_final:
            for i, g in enumerate([g for g in gols if g['lado'] == lado][:6]):
                texto(d, cx, cy + (285 + i * 42) * s, f"{g.get('nome') or ''}{' (contra)' if g['tipo'] == 'gol_contra' else ''} {minuto(j, g)}{"'" if g.get('seg') is not None else ''}", fonte(30 * s, 600), PRATA, 'mm')
    if placar_final: texto(d, W / 2, cy, f'{placar_final[0]} - {placar_final[1]}', fonte(150 * s), 'white', 'mm'); texto(d, W / 2, cy - 130 * s, 'Fim de jogo', fonte(38 * s, 900, True), VIOLETA, 'mm')
    else: texto(d, W / 2, cy, 'x', fonte(90 * s, 700), VIOLETA, 'mm')
    if j.get('apresenta'):
        pl = placa(j['apresenta'], 96, s, 420); texto(d, W / 2, H - 330 * s, 'Oferecimento', fonte(28 * s, 700), PRATA, 'mm'); cola(im, pl, W / 2, H - 235 * s)
    texto(d, W / 2, H - 110 * s, f"{j['fase']}  |  Champions Edition 2027", fonte(32 * s, 700), PRATA, 'mm'); return im.convert('RGB')


def minuto(j, l):
    if l.get('seg') is None: return ''
    return min(int(l['seg'] // 60) + 1, j['minutos']) + (l['periodo'] - 1) * j['minutos']


def relogio(j, sec):
    half = j['minutos'] * 60; f = lambda x: f'{int(x) // 60:02d}:{int(x) % 60:02d}'; sec = max(0, sec)
    return f(sec) if sec < half + 1 else f'{f(half)} +{math.ceil((sec - half) / 60)}'


def lista_placar(j, trocas, dur, tmp, s):
    """Uma imagem de placar para cada estado (segundo, gols casa, gols fora, período, relógio) e a lista para o ffmpeg."""
    lst = []; feito = {}
    for i, (t, *ch) in enumerate(trocas):
        ch = tuple(ch)
        if ch not in feito: feito[ch] = f'{tmp}/pl{len(feito)}.png'; placar(j, *ch, s).save(feito[ch], compress_level=1)
        lst.append(f"file '{feito[ch]}'\nduration {(trocas[i + 1][0] if i + 1 < len(trocas) else dur + 1) - t:.3f}")
    ims = {f: Image.open(f) for f in feito.values()}; mw = max(i.width for i in ims.values()); mh = max(i.height for i in ims.values())
    for f, i in ims.items():
        if i.size != (mw, mh): o = Image.new('RGBA', (mw, mh), (0, 0, 0, 0)); o.paste(i, (0, 0)); o.save(f, compress_level=1)
    open(f'{tmp}/pl.txt', 'w').write('\n'.join(lst) + '\n')


def momento(j, t, antes, saida, tmp, W, H, fps):
    """Um trecho dos melhores momentos: o lance com placar e, se foi gol, o aviso e o replay lento logo depois."""
    v = probe(t['arquivo']); s = H / 1080; c = t['no_video']; g = t.get('gol'); g = g and {'tipo': 'gol', **g}; ini = t.get('ini', max(0, c - 8)); fim = min(v['dur'], t.get('fim', c + 5)); n1 = fim - ini
    r0 = max(0, c - ANTES); r1 = min(v['dur'], c + DEPOIS) - r0; tot = n1 + (r1 * LENTO if g else 0); M = round(44 * s); sb = round(14 * s)
    per = '1º T' if t['periodo'] == 1 else '2º T'; tg = c - ini; depois = list(antes)
    if g: depois[0 if g['lado'] == 'casa' else 1] += 1
    c0 = t['seg'] - tg if t.get('seg') is not None else None
    marcos = {0.0} | ({round(tg, 3)} if g else set()); k = math.floor(c0) + 1 if c0 is not None else 0
    while c0 is not None and k - c0 < n1: marcos.add(round(max(0, k - c0), 3)); k += 1
    lista_placar(j, [(x, *(depois if x >= round(tg, 3) else antes), per, relogio(j, c0 + x + .001) if c0 is not None else '') for x in sorted(marcos)], tot, tmp, s)
    figura(LOGO, round(112 * s)).save(f'{tmp}/logo.png'); selo('REPLAY', s).save(f'{tmp}/selo.png'); faixa(W, H).save(f'{tmp}/faixa.png')
    escala = f'scale={W}:{H}:force_original_aspect_ratio=decrease,'; fecha = f'pad={W}:{H}:-1:-1,setsar=1,fps={fps}'
    ent = ['-ss', f'{ini:.3f}', '-t', f'{tot:.3f}', '-i', t['arquivo'], '-f', 'concat', '-safe', '0', '-i', f'{tmp}/pl.txt', '-i', f'{tmp}/logo.png', '-i', f'{tmp}/faixa.png']; n = 4
    g_ = [f'[0:v]trim=0:{n1:.3f},{escala}{trata(v)}{fecha}[b]']; cur = 'b'
    if g:
        ent += ['-ss', f'{r0:.3f}', '-t', f'{r1:.3f}', '-i', t['arquivo'], '-i', f'{tmp}/selo.png']
        g_ += [f'[4:v]{escala}{trata(v, True)}setpts=(PTS-STARTPTS)*{LENTO},{fecha}[r]', '[b][r]concat=n=2:v=1:a=0[c]', f"[c][5:v]overlay=x=W-w-{M}:y={M + round(130 * s)}:enable='gte(t,{n1:.3f})'[s]"]; cur = 's'; n = 6
    g_ += [f'[{cur}][1:v]overlay=x={M - sb}:y={M - sb}:eof_action=repeat[p]', f'[p][2:v]overlay=x=W-w-{M}:y={M}[q]']; cur = 'q'
    if g:
        av = aviso(j, g, s); av.save(f'{tmp}/av.png'); ent += ['-i', f'{tmp}/av.png']; w = av.width
        x = f"{M - round(18 * s)}-({w}+{M})*(pow(1-min((t-{tg:.3f})/0.45\\,1)\\,3)+pow(max((t-{tg + CARD - .4:.3f})/0.4\\,0)\\,3))"
        g_.append(f"[{cur}][{n}:v]overlay=x='{x}':y=H-h-{M - round(18 * s)}:enable='between(t,{tg:.3f},{tg + CARD:.3f})'[a]"); cur = 'a'; n += 1
    pats = j.get('patrocinadores') or []
    if pats:
        placa(pats[t['i'] % len(pats)], 74, s).save(f'{tmp}/pat.png'); ent += ['-i', f'{tmp}/pat.png']; g_.append(f'[{cur}][{n}:v]overlay=x=W-w-{M}:y=H-h-{M}[k]'); cur = 'k'; n += 1
    # a faixa cobre a tela em cada emenda: metade no fim de um trecho, metade no começo do outro
    em = [0, tot] + ([n1] if g else []); g_.append(f'[3:v]split={len(em)}' + ''.join(f'[f{i}]' for i in range(len(em))))
    for i, x in enumerate(em): g_.append(f"[{cur}][f{i}]overlay=x='-w+(W+w)*(t-{x - .45:.3f})/0.9':y=0:enable='between(t,{x - .45:.3f},{x + .45:.3f})'[z{i}]"); cur = f'z{i}'
    if v['audio']: g_.append(f'[0:a]apad,atrim=0:{tot:.3f},afade=in:st=0:d=0.25,afade=out:st={max(0, min(tot, v["dur"] - ini) - .5):.3f}:d=0.5[som]')
    else: g_.append(f'anullsrc=r=48000:cl=stereo,atrim=0:{tot:.3f}[som]')
    run([*ent, '-filter_complex', ';'.join(g_), '-map', f'[{cur}]', '-map', '[som]', *Q, *A, '-t', f'{tot:.3f}', saida])
    return depois


def melhores(j, out, W, H, fps, nome):
    """Vídeo de melhores momentos do jogo, montado com os trechos na ordem, mais um corte vertical por gol."""
    pl = list(j.get('placar_inicial', [0, 0])); segs = []; gols = []
    with tempfile.TemporaryDirectory() as tmp:
        cartela(abertura(j, W, H), 3, f'{tmp}/ab.mp4', tmp, fps); segs.append(f'{tmp}/ab.mp4')
        for i, t in enumerate(j['trechos']):
            t['i'] = i; antes = t.get('placar', pl); f = f'{tmp}/m{i}.mp4'; pl = momento(j, t, antes, f, tmp, W, H, fps); segs.append(f); g = t.get('gol')
            if g:
                g = {'tipo': 'gol', **g, 't': t['no_video'], 'seg': t.get('seg'), 'periodo': t['periodo']}; gols.append(g)
                if j.get('cortes', True): c = f"{out}/Gol {pl[0]}-{pl[1]} {g.get('nome') or g['lado']} - {nome}.mp4"; corte(j, t, g, pl, c, tmp); print('corte:', c, flush=True)
        cartela(abertura(j, W, H, j.get('placar_final', pl), j.get('lances') or gols), 5, f'{tmp}/fim.mp4', tmp, fps); segs.append(f'{tmp}/fim.mp4')
        open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{s}'\n" for s in segs)); f = f'{out}/Melhores momentos - {nome}.mp4'
        run(['-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-c', 'copy', '-movflags', '+faststart', f]); print('melhores momentos:', f)


def parte(j, p, gols, antes, saida, tmp, W, H, fps):
    v = probe(p['arquivo']); s = H / 1080; dur = v['dur']; c0 = p['relogio']; per = '1º T' if p['periodo'] == 1 else '2º T'
    for g in gols: g['t'] = g['no_video'] if g.get('no_video') is not None else max(0.5, g['seg'] - c0 - REACAO)
    gols.sort(key=lambda g: g['t'])
    # placar: uma imagem por segundo de relógio, trocando também na hora do gol
    cortes = {0.0}; k = math.floor(c0) + 1
    while k - c0 < dur: cortes.add(round(k - c0, 3)); k += 1
    cortes |= {round(g['t'], 3) for g in gols if g['t'] < dur}
    if p.get('fim'): cortes.add(round(p['fim'], 3))
    trocas = []
    for t in sorted(cortes):
        gh = antes[0] + sum(g['t'] <= t for g in gols if g['lado'] == 'casa'); ga = antes[1] + sum(g['t'] <= t for g in gols if g['lado'] == 'fora')
        acabou = p.get('fim') and t >= p['fim'] - .001
        trocas.append((t, gh, ga, ('INTERVALO' if p['periodo'] == 1 else 'FIM') if acabou else per, '' if acabou else relogio(j, c0 + t + .001)))
    lista_placar(j, trocas, dur, tmp, s)
    lg = figura(LOGO, round(112 * s)); lg.save(f'{tmp}/logo.png'); selo('REPLAY', s).save(f'{tmp}/selo.png'); faixa(W, H).save(f'{tmp}/faixa.png')
    ent = ['-i', p['arquivo'], '-f', 'concat', '-safe', '0', '-i', f'{tmp}/pl.txt', '-i', f'{tmp}/logo.png']; n = 3
    escala = f'scale={W}:{H}:force_original_aspect_ratio=decrease,'; fecha = f'pad={W}:{H}:-1:-1,setsar=1,fps={fps}'
    norma = escala + trata(v) + fecha
    g_ = [f'[0:v]{norma}[b]']; cur = 'b'; faixas = []
    for i, g in enumerate(gols):
        prox = gols[i + 1]['t'] if i + 1 < len(gols) else 1e9; ini = max(0, g['t'] - ANTES); jan = g['t'] + DEPOIS - ini
        a = g['t'] + ESPERA; b = a + jan * LENTO; g['replay'] = (a, b) if b + .5 < min(dur, prox - 1) else None
        if not g['replay']: continue
        ent += ['-ss', f'{ini:.3f}', '-t', f'{jan:.3f}', '-i', p['arquivo']]
        g_.append(f"[{n}:v]{escala}{trata(v, True)}setpts=(PTS-STARTPTS)*{LENTO}+{a:.3f}/TB,{fecha}[r{i}]"); g_.append(f"[{cur}][r{i}]overlay=eof_action=pass:enable='between(t,{a:.3f},{b:.3f})'[c{i}]"); cur = f'c{i}'; n += 1
        faixas += [a, b]
    M = round(44 * s); sb = round(14 * s); sel = [g['replay'] for g in gols if g['replay']]
    if sel:
        ent += ['-i', f'{tmp}/selo.png']; en = '+'.join(f'between(t,{a:.3f},{b:.3f})' for a, b in sel)
        g_.append(f"[{cur}][{n}:v]overlay=x=W-w-{M}:y={M + round(130 * s)}:enable='{en}'[s]"); cur = 's'; n += 1
    g_.append(f"[{cur}][1:v]overlay=x={M - sb}:y={M - sb}:eof_action=repeat[p]"); g_.append(f'[p][2:v]overlay=x=W-w-{M}:y={M}[q]'); cur = 'q'
    for i, g in enumerate(gols):
        f = f"{tmp}/av{i}.png"; av = aviso(j, g, s); av.save(f); ent += ['-i', f]; t = g['t']; w = av.width
        x = f"{M - round(18 * s)}-({w}+{M})*(pow(1-min((t-{t:.3f})/0.45\\,1)\\,3)+pow(max((t-{t + CARD - .4:.3f})/0.4\\,0)\\,3))"
        g_.append(f"[{cur}][{n}:v]overlay=x='{x}':y=H-h-{M - round(18 * s)}:enable='between(t,{t:.3f},{t + CARD:.3f})'[a{i}]"); cur = f'a{i}'; n += 1
    pats = j.get('patrocinadores') or []
    for i, f in enumerate(pats):
        placa(f, 74, s).save(f'{tmp}/pat{i}.png'); ent += ['-i', f'{tmp}/pat{i}.png']
        g_.append(f"[{cur}][{n}:v]overlay=x=W-w-{M}:y=H-h-{M}:enable='between(mod(t\\,{10 * len(pats)})\\,{10 * i}\\,{10 * i + 9.96:.2f})'[k{i}]"); cur = f'k{i}'; n += 1
    if faixas:
        ent += ['-i', f'{tmp}/faixa.png']; d_ = .9
        g_.append(f"[{n}:v]split={len(faixas)}" + ''.join(f'[f{i}]' for i in range(len(faixas)))) if len(faixas) > 1 else g_.append(f'[{n}:v]null[f0]')
        for i, c in enumerate(faixas):
            a = c - d_ / 2; g_.append(f"[{cur}][f{i}]overlay=x='-w+(W+w)*(t-{a:.3f})/{d_}':y=0:enable='between(t,{a:.3f},{a + d_:.3f})'[z{i}]"); cur = f'z{i}'
        n += 1
    if v['audio']: au = ['-map', '0:a:0']
    else: ent += ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']; au = ['-map', f'{n}:a']
    run([*ent, '-filter_complex', ';'.join(g_), '-map', f'[{cur}]', *au, *Q, *A, '-t', f'{dur:.3f}', saida])
    return [antes[0] + sum(g['lado'] == 'casa' for g in gols), antes[1] + sum(g['lado'] == 'fora' for g in gols)]


def cartela(im, seg, saida, tmp, fps):
    im.save(f'{tmp}/cart.png'); run(['-loop', '1', '-framerate', fps, '-t', seg, '-i', f'{tmp}/cart.png', '-f', 'lavfi', '-t', seg, '-i', 'anullsrc=r=48000:cl=stereo', '-vf', f'fade=in:st=0:d=0.4,fade=out:st={seg - .4}:d=0.4,setsar=1', *Q, *A, '-shortest', saida])


@lru_cache(None)
def arquivo(px, peso=800, larg_=62):
    f = ImageFont.truetype(os.path.join(AQUI, 'fontes', 'Archivo.ttf'), max(6, round(px))); f.set_variation_by_axes([peso, larg_]); return f


# Corte vertical único para Reels, TikTok, Shorts e Stories. Tudo o que importa fica entre y=250 e y=1490
# e à esquerda de x=960: fora dali os aplicativos põem nome, legenda e botões.
JANELA = (560, 810)


def moldura(j, g, placar_):
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0)); d = ImageDraw.Draw(im); t = j[g['lado']]; M = 65; y, h = JANELA
    fN = arquivo(128); c = figura(j['casa']['escudo'], 104); f = figura(j['fora']['escudo'], 104); pl = f'{placar_[0]} - {placar_[1]}'; w = larg(pl, fN); cy = 320
    cola(im, c, M + 52, cy); d.text((M + 104 + 30, cy), pl, font=fN, fill='white', anchor='lm'); cola(im, f, M + 104 + 60 + w + 52, cy)
    lg = figura(LINHA, 250) if os.path.exists(LINHA) else figura(LOGO, 120); im.alpha_composite(lg, (1080 - M - lg.width, cy - lg.height // 2))
    nome = g.get('nome') or t['nome']; tit = f"{'Gol contra' if g['tipo'] == 'gol_contra' else 'Gol de'} {nome}".upper(); px = 168
    while larg(tit, arquivo(px)) > 950: px *= .97
    d.text((M, y - 28), tit, font=arquivo(px), fill='white', anchor='ls')
    of = j.get('apresenta') or next(iter(j.get('patrocinadores') or []), None); cy = y + h + 76
    if of:
        k = arquivo(40, 600, 100); d.text((M, cy), 'Oferecimento', font=k, fill='white', anchor='lm'); p_ = placa(of, 56, 1, 430); im.alpha_composite(p_, (round(M + larg('Oferecimento', k) + 28), round(cy - p_.height / 2)))
    else: d.text((M, cy), j['fase'], font=arquivo(40, 600, 100), fill='white', anchor='lm')
    return im


def corte(j, p, g, placar_, saida, tmp):
    """Vertical 1080x1920 para Reels, TikTok, Shorts e Stories: o gol e depois o replay lento."""
    moldura(j, g, placar_).save(f'{tmp}/v.png')
    selo('REPLAY', 1.2).save(f'{tmp}/vs.png'); ini = max(0, g['t'] - 8); n1 = g['t'] + 3.5 - ini; r0 = max(0, g['t'] - ANTES); r1 = g['t'] + DEPOIS - r0; v = probe(p['arquivo']); aud = v['audio']
    base = "split[x][y];[x]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,scale=270:480,gblur=sigma=14,drawbox=c=0x070B24@0.62:t=fill,scale=1080:1920[bg];[y]scale=1080:810:force_original_aspect_ratio=increase,crop=1080:810:x='(iw-1080)*FOCO':y='(ih-810)/2'[fg];[bg][fg]overlay=0:560,setsar=1,fps=30"
    base = base.replace('FOCO', f"{g.get('foco', .5):.3f}")
    alt = 'scale=-2:1080,' if v['h'] > 1080 and v['w'] > v['h'] else ''
    fc = f"[0:v]{alt}{trata(v)}{base}[a];[1:v]{alt}{trata(v, True)}setpts=(PTS-STARTPTS)*{LENTO},{base.replace('[x]', '[x2]').replace('[y]', '[y2]').replace('[bg]', '[bg2]').replace('[fg]', '[fg2]')}[r0];[r0][3:v]overlay=x=W-w-30:y=590[r];[a][r]concat=n=2:v=1:a=0[c];[c][2:v]overlay=0:0[v]"
    fc += f";[0:a]apad,atrim=0:{n1 + r1 * LENTO:.3f},afade=out:st={n1:.3f}:d=1[s]" if aud else f';anullsrc=r=48000:cl=stereo,atrim=0:{n1 + r1 * LENTO:.3f}[s]'
    run(['-ss', f'{ini:.3f}', '-t', f'{n1:.3f}', '-i', p['arquivo'], '-ss', f'{r0:.3f}', '-t', f'{r1:.3f}', '-i', p['arquivo'], '-i', f'{tmp}/v.png', '-i', f'{tmp}/vs.png', '-filter_complex', fc, '-map', '[v]', '-map', '[s]', *Q, *A, saida])


def main():
    j = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    j.setdefault('minutos', 10); i0 = probe((j.get('trechos') or j['partes'])[0]['arquivo']); H = min(1080, i0['h']); W = round(H * 16 / 9 / 2) * 2; fps = 60 if i0['fps'] > 45 else 30
    nome = j.get('nome_arquivo') or f"{j['casa']['nome']} x {j['fora']['nome']}"; placar_ = list(j.get('placar_inicial', [0, 0])); segs = []
    if j.get('trechos'): return melhores(j, out, W, H, fps, nome)
    with tempfile.TemporaryDirectory() as tmp:
        if j.get('abertura', True): cartela(abertura(j, W, H), 4, f'{tmp}/ab.mp4', tmp, fps); segs.append(f'{tmp}/ab.mp4')
        for i, p in enumerate(j['partes']):
            fim = p['relogio'] + probe(p['arquivo'])['dur']; gols = [dict(l) for l in j['lances'] if l['periodo'] == p['periodo'] and l['tipo'] in ('gol', 'gol_contra') and p['relogio'] <= l['seg'] < fim + REACAO]
            f = f'{tmp}/p{i}.mp4'; antes = list(placar_); placar_ = parte(j, p, gols, antes, f, tmp, W, H, fps); segs.append(f); print(f'parte {i + 1}: {len(gols)} gol(s), placar {placar_[0]} x {placar_[1]}', flush=True)
            if j.get('cortes', True):
                pl = list(antes)
                for g in gols:
                    pl[0 if g['lado'] == 'casa' else 1] += 1; c = f"{out}/Gol {pl[0]}-{pl[1]} {g.get('nome') or g['lado']} - {nome}.mp4"; corte(j, p, g, pl, c, tmp); print('corte:', c, flush=True)
        if j.get('encerramento', True): cartela(abertura(j, W, H, placar_, [l for l in j['lances'] if l['tipo'] in ('gol', 'gol_contra')]), 6, f'{tmp}/fim.mp4', tmp, fps); segs.append(f'{tmp}/fim.mp4')
        open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{s}'\n" for s in segs)); run(['-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-c', 'copy', '-movflags', '+faststart', f'{out}/{nome}.mp4']); print('jogo:', f'{out}/{nome}.mp4')


if __name__ == '__main__': main()
