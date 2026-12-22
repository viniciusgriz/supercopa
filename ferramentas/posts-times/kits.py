"""Transforma a foto de cada camisa (vitrine) no tronco do card: recorte do peito com ombros, gola vazada."""
import math
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageEnhance

CW, PH = 232, 284
YB = 190            # altura (no card) do ponto mais baixo da gola, onde o pescoço encontra a camisa
S = 4               # supersampling da máscara

# cx, top, ybot, hw: centro da gola, topo da abertura, ponto mais baixo da borda interna da gola da frente,
# meia-largura da abertura (pixels da foto). wc: largura da foto que vira a largura do card.
# slope: queda do ombro (pixels no card por pixel de distância), v: gola em V.
K = {
    'liverpool':         dict(cx=197, top=33, ybot=64,  hw=46,  wc=250, slope=0.42, rib=(176, 16, 32)),
    'manchester-united': dict(cx=213, top=82, ybot=117, hw=42,  wc=210, slope=0.46, rib=(18, 18, 20), clear_bg=True),
    'real-madrid':       dict(cx=211, top=8,  ybot=31,  hw=50,  wc=252, slope=0.42, rib=(248, 248, 250)),
    'borussia':          dict(cx=213, top=4,  ybot=63,  hw=55,  wc=300, slope=0.40, rib=None),
    'bayern':            dict(cx=222, top=12, ybot=31,  hw=42,  wc=280, slope=0.42, rib=None),
    'inter':             dict(cx=343, top=60, ybot=148, hw=77,  wc=480, slope=0.40, rib=None, v=True),
    'barcelona':         dict(cx=513, top=32, ybot=140, hw=119, wc=640, slope=0.40, rib=(28, 38, 104)),
    'psg':               dict(cx=108, top=4,  ybot=19,  hw=26,  wc=132, slope=0.42, rib=(26, 33, 66)),
}


def torso(slug, src):
    p = K[slug]
    im = Image.open(src).convert('RGB')
    s = CW / p['wc']
    # recorte na foto que corresponde ao card inteiro
    x0 = p['cx'] - (CW / 2) / s
    y0 = p['ybot'] - YB / s
    box = (x0, y0, x0 + CW / s, y0 + PH / s)
    big = im.transform((CW * S, PH * S), Image.Transform.EXTENT, box, Image.BICUBIC, fillcolor=(255, 255, 255))
    if s > 1.2:
        big = big.filter(ImageFilter.UnsharpMask(radius=2 * S, percent=60, threshold=2))
    # máscara: ombros sintéticos e gola vazada
    hw = p['hw'] * s * S
    depth = (p['ybot'] - p['top']) * s * S
    cx, yb = CW / 2 * S, YB * S
    ytop = yb - depth
    m = Image.new('L', (CW * S, PH * S), 0)
    d = ImageDraw.Draw(m)
    pts = []
    # ombro esquerdo: da borda do card até o canto da gola, levemente arredondado
    for i in range(0, 41):
        t = i / 40
        x = t * (cx - hw)
        dist = (cx - hw) - x
        y = ytop + p['slope'] * dist * (0.85 + 0.15 * t) + 6 * S * math.sin(math.pi * t) * 0
        pts.append((x, y))
    # gola: metade de baixo de uma elipse (ou V)
    for i in range(0, 61):
        a = math.pi - math.pi * i / 60
        if p.get('v'):
            u = i / 60
            x = cx - hw + 2 * hw * u
            y = ytop + depth * (1 - abs(2 * u - 1)) ** 1.0
        else:
            x = cx + hw * math.cos(a)
            y = ytop + depth * math.sin(a)
        pts.append((x, y))
    for i in range(0, 41):
        t = i / 40
        x = cx + hw + t * (CW * S - (cx + hw))
        dist = x - (cx + hw)
        y = ytop + p['slope'] * dist * (0.85 + 0.15 * (1 - t))
        pts.append((x, y))
    pts += [(CW * S, PH * S), (0, PH * S)]
    d.polygon(pts, fill=255)
    out = big.convert('RGBA')
    if p.get('clear_bg'):
        # tira a parede atrás da camisa (pixels claros e sem cor ligados à borda da imagem)
        import numpy as np
        from scipy import ndimage
        a = np.asarray(big).astype(int)
        mx, mn = a.max(2), a.min(2)
        cand = (mx > 70) & ((mx - mn) < 40)
        lab, n = ndimage.label(cand)
        edge_ids = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
        bgm = np.isin(lab, list(edge_ids))
        bgm = ndimage.binary_dilation(bgm, iterations=S)
        keep = Image.fromarray(((~bgm) * 255).astype('uint8'))
        m = ImageChops.multiply(m, keep)
    # gola sintética por cima da borda, quando a da foto não aparece bem
    if p.get('rib'):
        rib = Image.new('L', (CW * S, PH * S), 0)
        rd = ImageDraw.Draw(rib)
        w = 7 * S
        arc = [pt for pt in pts[41:102]]
        rd.line(arc, fill=255, width=w, joint='curve')
        rib = Image.composite(rib, Image.new('L', rib.size, 0), m)
        col = Image.new('RGBA', out.size, p['rib'] + (255,))
        shade = Image.new('RGBA', out.size, (0, 0, 0, 255))
        out = Image.composite(col, out, rib)
        light = sum(p['rib']) > 600
        edge = rib.filter(ImageFilter.GaussianBlur(1.5 * S)).point(lambda v: (22 if light else 60) if 20 < v < 200 else 0)
        out = Image.composite(shade, out, edge)
    # sombra suave da gola sobre o peito (dá volume)
    out.putalpha(m)
    return out.resize((CW, PH), Image.LANCZOS)


if __name__ == '__main__':
    import os
    os.makedirs('/home/claude/tpl/kits', exist_ok=True)
    tiles = []
    for slug in K:
        t = torso(slug, f'/home/claude/tpl/src/{slug}.jpg')
        t.save(f'/home/claude/tpl/kits/{slug}.png')
        card = Image.new('RGBA', (CW, PH), (253, 253, 255, 255))
        sil = Image.new('RGBA', (CW, PH), (0, 0, 0, 0))
        d = ImageDraw.Draw(sil)
        d.ellipse((CW / 2 - 50, 40, CW / 2 + 50, 165), fill=(205, 170, 150, 255))
        d.rectangle((CW / 2 - 28, 140, CW / 2 + 28, 230), fill=(195, 160, 140, 255))
        card.alpha_composite(sil)
        card.alpha_composite(t)
        tiles.append(card)
    sheet = Image.new('RGB', (len(tiles) * (CW + 10), PH), 'white')
    for i, c in enumerate(tiles):
        sheet.paste(c.convert('RGB'), (i * (CW + 10), 0))
    sheet.save('/home/claude/tpl/torsos.png')
    print('ok')
