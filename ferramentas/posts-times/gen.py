"""Molde dos posts de anúncio dos times (Supercopa Racha 2027), no estilo dos posts da Champions 2023.

Saídas por time (pasta out/):
  preview_<slug>.png  - como fica, com silhueta cinza no lugar do rosto
  molde_<slug>.png    - o post inteiro com o espaço do rosto transparente (a foto vai por baixo)
E um PPTX com os 8 times em camadas (fundo, foto de exemplo trocável, camisa, nome editável).
"""
import json, os, sys, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

W, H = 1080, 1350
COLS, CW, GAP = 4, 232, 20
MX = (W - (COLS * CW + (COLS - 1) * GAP)) // 2
PH, PILL, PGAP = 284, 54, 12
ROW_Y = [372, 762]
SHIRT_TOP = 0.56          # onde começam os ombros, em fração da altura da foto
FONT = '/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf'
CREST_DIR = '/home/claude/supercopa/public/escudos'
LOGO = '/home/claude/supercopa/public/logo.png'
KITS = '/home/claude/tpl/kits'   # torsos prontos: <slug>.png e <slug>_gk.png (CW x PH, RGBA)
OUT = '/home/claude/tpl/out'
os.makedirs(OUT, exist_ok=True)


def font(size, weight='Black'):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def vgrad(w, h, stops):
    """stops: [(pos 0..1, '#hex')]"""
    im = Image.new('RGB', (1, h))
    px = im.load()
    st = [(p, hexrgb(c)) for p, c in stops]
    for y in range(h):
        t = y / max(1, h - 1)
        for i in range(len(st) - 1):
            if st[i][0] <= t <= st[i + 1][0]:
                u = (t - st[i][0]) / max(1e-6, st[i + 1][0] - st[i][0])
                px[0, y] = lerp(st[i][1], st[i + 1][1], u)
                break
    return im.resize((w, h))


def hgrad(w, h, stops):
    return vgrad(h, w, stops).transpose(Image.Transpose.ROTATE_90).transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize((w, h))


def card_boxes(n):
    boxes = []
    rows = [min(n, 4), max(0, n - 4)]
    k = 0
    for r, cnt in enumerate(rows):
        if not cnt:
            continue
        total = cnt * CW + (cnt - 1) * GAP
        x0 = (W - total) // 2
        for c in range(cnt):
            x = x0 + c * (CW + GAP)
            boxes.append((x, ROW_Y[r]))
            k += 1
    return boxes


def background():
    bg = vgrad(W, H, [(0, '#6c3fd4'), (0.10, '#7a46e0'), (0.25, '#5a2fd2'), (0.27, '#8a2be6'), (0.80, '#8b2fe6'), (0.83, '#4b1ca8'), (1, '#6a3ad8')])
    d = ImageDraw.Draw(bg)
    # faixa do cabeçalho
    band = hgrad(W, 124, [(0, '#2a1fc9'), (0.5, '#3424d6'), (1, '#2b25c2')])
    bg.paste(band, (0, 138))
    hl = Image.new('RGB', (W, 3), (90, 80, 235))
    bg.paste(hl, (0, 138))
    # sombra embaixo da faixa
    sh = vgrad(W, 82, [(0, '#170a5c'), (0.55, '#3b0f9a'), (1, '#8a2be6')])
    bg.paste(sh, (0, 262))
    # painel dos cards com brilho suave no centro
    glow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(glow).ellipse((-200, 380, W + 200, 1120), fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    light = Image.new('RGB', (W, H), (160, 80, 250))
    bg = Image.composite(light, bg, glow)
    # faixa clara diagonal no topo, como no post de 2023
    streak = Image.new('L', (W, H), 0)
    ImageDraw.Draw(streak).polygon([(0, 0), (380, 0), (180, 138), (0, 138)], fill=60)
    streak = streak.filter(ImageFilter.GaussianBlur(40))
    bg = Image.composite(Image.new('RGB', (W, H), (150, 110, 245)), bg, streak)
    # granulado
    random.seed(7)
    noise = Image.effect_noise((W, H), 18).convert('L')
    noise = Image.merge('RGB', [noise] * 3)
    bg = ImageChops.add(bg, ImageChops.subtract(noise, Image.new('RGB', (W, H), (128, 128, 128))), 1, 0)
    bg = Image.blend(bg, vgrad(W, H, [(0, '#6c3fd4'), (1, '#6c3fd4')]), 0)
    return bg


def fit_text(text, maxw, size, minsize, weight):
    s = size
    while s > minsize:
        f = font(s, weight)
        if f.getlength(text) <= maxw:
            return f
        s -= 1
    return font(minsize, weight)


def shirt_layer(team, gk):
    """Torso do card (CW x PH, RGBA). Usa o recorte da camisa real se existir; senão desenha um provisório."""
    for name in ([f"{team['slug']}_gk.png"] if gk else []) + [f"{team['slug']}.png"]:
        p = os.path.join(KITS, name)
        if os.path.exists(p):
            return Image.open(p).convert('RGBA').resize((CW, PH), Image.LANCZOS)
    s = 3
    im = Image.new('RGBA', (CW * s, PH * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    col = (200, 205, 215, 255) if gk else (150, 155, 170, 255)
    top = int(PH * SHIRT_TOP * s)
    w, h = CW * s, PH * s
    neck_w = int(w * 0.20)
    cx = w // 2
    body = [(0, top + int(0.10 * h)), (int(w * 0.22), top), (cx - neck_w // 2, top - int(0.02 * h)),
            (cx, top + int(0.07 * h)), (cx + neck_w // 2, top - int(0.02 * h)), (int(w * 0.78), top),
            (w, top + int(0.10 * h)), (w, h), (0, h)]
    d.polygon(body, fill=col)
    d.line([(cx - neck_w // 2, top - int(0.02 * h)), (cx, top + int(0.07 * h)), (cx + neck_w // 2, top - int(0.02 * h))], fill=(110, 115, 130, 255), width=4 * s)
    return im.resize((CW, PH), Image.LANCZOS)


def head_silhouette():
    s = 3
    im = Image.new('RGBA', (CW * s, PH * s), (253, 253, 255, 255))
    d = ImageDraw.Draw(im)
    cx = CW * s // 2
    g = (214, 217, 228, 255)
    d.rounded_rectangle((cx - 30 * s, 120 * s, cx + 30 * s, 175 * s), 10 * s, fill=g)      # pescoço
    d.ellipse((cx - 52 * s, 28 * s, cx + 52 * s, 150 * s), fill=g)                         # cabeça
    return im.resize((CW, PH), Image.LANCZOS)


def label(text):
    return text.upper()


def build(team):
    bg = background()
    d = ImageDraw.Draw(bg)
    # escudo
    crest = None
    if team['crest']:
        crest = Image.open(os.path.join(CREST_DIR, team['crest'] + '.png')).convert('RGBA')
    elif os.path.exists(os.path.join(KITS, f"crest_{team['slug']}.png")):
        crest = Image.open(os.path.join(KITS, f"crest_{team['slug']}.png")).convert('RGBA')
    cs = 168
    if crest:
        crest.thumbnail((cs, cs), Image.LANCZOS) if max(crest.size) > cs else None
        r = cs / max(crest.size)
        crest = crest.resize((round(crest.size[0] * r), round(crest.size[1] * r)), Image.LANCZOS)
        shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        cx, cy = 52 + (cs - crest.size[0]) // 2, 200 - crest.size[1] // 2
        sa = crest.split()[3].point(lambda a: a * 0.45)
        shadow.paste((10, 0, 60, 255), (cx + 4, cy + 8), sa)
        shadow = shadow.filter(ImageFilter.GaussianBlur(8))
        bg.paste(shadow, (0, 0), shadow)
        bg.paste(crest, (cx, cy), crest)
    else:
        d.ellipse((60, 124, 212, 276), outline=(255, 255, 255, 160), width=3)
        f = font(22, 'Bold')
        d.text((136, 200), 'ESCUDO', font=f, fill=(255, 255, 255), anchor='mm')
    # nome do time
    name = team['team'].upper()
    f = fit_text(name, W - 250 - 44, 80, 40, 'Black')
    tx, ty = 248, 202
    d.text((tx + 3, ty + 4), name, font=f, fill=(20, 8, 90), anchor='lm')
    d.text((tx, ty), name, font=f, fill=(255, 255, 255), anchor='lm')
    # logo
    logo = Image.open(LOGO).convert('RGBA').resize((176, 176), Image.LANCZOS)
    m = Image.new('L', (176 * 3, 176 * 3), 0)
    ImageDraw.Draw(m).ellipse((0, 0, 176 * 3, 176 * 3), fill=255)
    logo.putalpha(ImageChops.multiply(logo.split()[3], m.resize((176, 176), Image.LANCZOS)))
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((W // 2 - 100, 1144, W // 2 + 100, 1344), fill=(170, 120, 255, 120))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    bg.paste(glow, (0, 0), glow)
    bg.paste(logo, (W // 2 - 88, 1156), logo)

    players = team['players']
    boxes = card_boxes(len(players))
    pills = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pills)
    # sombra dos cards
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    for (x, y) in boxes:
        sd.rounded_rectangle((x + 2, y + 6, x + CW + 2, y + PH + PGAP + PILL + 6), 8, fill=(40, 0, 110, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(9))
    bg.paste(sh, (0, 0), sh)
    names = []
    for (x, y), (pname, gk) in zip(boxes, players):
        py = y + PH + PGAP
        pd.rounded_rectangle((x, py, x + CW, py + PILL), 12, fill=(36, 20, 198, 255))
        pd.rounded_rectangle((x, py, x + CW, py + 3), 2, fill=(70, 56, 230, 255))
        names.append((label(pname), x, py))
    bg = bg.convert('RGBA')
    bg.alpha_composite(pills)
    base = bg.copy()                                  # fundo sem os nomes (para o PPTX)
    d = ImageDraw.Draw(bg)
    for t, x, py in names:
        f = fit_text(t, CW - 18, 27, 15, 'ExtraBold')
        d.text((x + CW // 2, py + PILL // 2 + 1), t, font=f, fill=(255, 255, 255), anchor='mm')

    # cards: branco embaixo, camisa em cima
    sil = head_silhouette()
    preview = bg.copy()
    molde = bg.copy()
    shirts = []
    for (x, y), (pname, gk) in zip(boxes, players):
        shirt = shirt_layer(team, gk)
        shirts.append((shirt, x, y))
        card = Image.new('RGBA', (CW, PH), (253, 253, 255, 255))
        preview.paste(card, (x, y))
        preview.alpha_composite(sil, (x, y))
        preview.alpha_composite(shirt, (x, y))
        # molde: janela transparente onde não tem camisa
        hole = Image.new('RGBA', (CW, PH), (0, 0, 0, 0))
        hole.alpha_composite(shirt)
        molde.paste(hole, (x, y))
        base.paste(card, (x, y))
    preview.convert('RGB').save(f"{OUT}/preview_{team['slug']}.png")
    molde.save(f"{OUT}/molde_{team['slug']}.png")
    base.convert('RGB').save(f"{OUT}/base_{team['slug']}.png")
    return {'base': f"{OUT}/base_{team['slug']}.png", 'sil': sil, 'shirts': shirts, 'names': names, 'team': team}


def pptx(slides):
    from pptx import Presentation
    from pptx.util import Emu, Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
    px = lambda v: Emu(int(v * 9525))
    prs = Presentation()
    prs.slide_width, prs.slide_height = px(W), px(H)
    blank = prs.slide_layouts[6]
    os.makedirs(f'{OUT}/pptx_assets', exist_ok=True)
    sil_path = f'{OUT}/pptx_assets/foto_exemplo.png'
    slides[0]['sil'].convert('RGB').save(sil_path)
    for s in slides:
        sl = prs.slides.add_slide(blank)
        sl.shapes.add_picture(s['base'], 0, 0, px(W), px(H))
        for i, (shirt, x, y) in enumerate(s['shirts']):
            sl.shapes.add_picture(sil_path, px(x), px(y), px(CW), px(PH))
        for i, (shirt, x, y) in enumerate(s['shirts']):
            bb = shirt.getbbox()
            crop = shirt.crop(bb)
            p = f"{OUT}/pptx_assets/camisa_{s['team']['slug']}_{i}.png"
            crop.save(p)
            sl.shapes.add_picture(p, px(x + bb[0]), px(y + bb[1]), px(bb[2] - bb[0]), px(bb[3] - bb[1]))
        for t, x, py in s['names']:
            tb = sl.shapes.add_textbox(px(x), px(py), px(CW), px(PILL))
            tf = tb.text_frame
            tf.margin_left = tf.margin_right = px(6)
            tf.margin_top = tf.margin_bottom = 0
            tf.vertical_anchor = MSO_ANCHOR.MIDDLE
            tf.word_wrap = False
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER
            r = p.add_run()
            r.text = t
            f = fit_text(t, CW - 18, 27, 15, 'ExtraBold')
            r.font.size = Pt(f.size * 0.75)
            r.font.name = 'Montserrat ExtraBold'
            r.font.bold = True
            r.font.color.rgb = RGBColor(255, 255, 255)
    prs.save(f'{OUT}/supercopa_times_2027.pptx')


if __name__ == '__main__':
    teams = json.load(open('/home/claude/tpl/teams.json'))
    only = sys.argv[1:]
    res = [build(t) for t in teams if not only or t['slug'] in only]
    if not only:
        pptx(res)
    print('ok', len(res))
