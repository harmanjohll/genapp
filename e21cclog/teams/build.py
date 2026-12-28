#!/usr/bin/env python3
"""Makes the two Teams app packages that ICT uploads:

    teams/e21cclog_students.zip   the Log, for students (and any teacher who keeps a log)
    teams/e21cclog_teachers.zip   the console, for teachers only

Run it after changing anything here:  python3 e21cclog/teams/build.py   (needs Pillow)

An app's id never changes: Teams would take a new id for a new app. To send ICT a new package, raise VERSION.
The pages themselves are not in the package, only their address, so a new version of the Log needs no new package.
"""
import io, json, pathlib, zipfile
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
SITE = 'https://harmanjohll.github.io/genapp/e21cclog/'
VERSION = '1.0.0'
SCHEMA = '1.19'
NAVY, YELLOW, WHITE = (11, 27, 92), (255, 226, 0), (255, 255, 255)

APPS = {
    'students': {
        'id': '4ebd6b79-7164-4601-b171-179eae757cc8', 'entity': 'log', 'tab': 'My log', 'page': 'index.html', 'ground': WHITE,
        'name': 'E21CC Log', 'full': 'E21CC Log, Beatty Secondary School',
        'short': 'Your GROW and ACT journals, kept in your own OneDrive.',
        'about': 'The E21CC Log is where a Beattyian reflects on lessons, CCA, camps and competitions, claims an I can statement, and acts on feedback. It opens with your school account. Your log is kept in your own OneDrive. A teacher sees only the entries you share with them.',
    },
    'teachers': {
        'id': '62f4df2c-1afa-477b-b648-803085112de3', 'entity': 'console', 'tab': 'Console', 'page': 'teacher.html', 'ground': NAVY,
        'name': 'E21CC Log console', 'full': 'E21CC Log console, Beatty Secondary School',
        'short': 'Read what your students share, and reply in their logs.',
        'about': 'For teachers. The console gathers the E21CC Log entries your students share with you, lets you check each claim and write advice, and saves your reply into the student’s log. It opens with your school account and a PIN of your own. You see only what a student has shared with you.',
    },
}


def manifest(a):
    return {
        '$schema': f'https://developer.microsoft.com/en-us/json-schemas/teams/v{SCHEMA}/MicrosoftTeams.schema.json',
        'manifestVersion': SCHEMA, 'version': VERSION, 'id': a['id'],
        'developer': {'name': 'Beatty Secondary School', 'websiteUrl': 'https://www.beattysec.moe.edu.sg/', 'privacyUrl': SITE + 'privacy.html', 'termsOfUseUrl': SITE + 'privacy.html#use'},
        'name': {'short': a['name'], 'full': a['full']},
        'description': {'short': a['short'], 'full': a['about']},
        'icons': {'color': 'color.png', 'outline': 'outline.png'}, 'accentColor': '#0B1B5C',
        'staticTabs': [{'entityId': a['entity'], 'name': a['tab'], 'contentUrl': f"{SITE}{a['page']}?in=teams", 'websiteUrl': SITE + a['page'], 'scopes': ['personal']}],
        'permissions': ['identity'], 'validDomains': ['harmanjohll.github.io'],
    }


def crest():
    """The shield and its ribbon from the Log's icon, without the white card and the splashes behind them."""
    im = Image.open(HERE.parent / 'assets/icon-512.png').convert('RGB')
    shield = [(168, 158), (345, 158), (345, 326), (352, 325), (358, 334), (355, 350), (357, 366), (352, 380), (344, 385), (343, 397), (325, 409), (296, 416), (278, 416), (274, 412), (235, 416), (215, 411), (211, 402), (186, 396), (165, 389), (157, 378), (156, 352), (159, 347), (152, 342), (152, 333), (160, 329), (168, 334)]
    mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).polygon(shield, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), mask)
    px = out.load()   # paper around the ribbon inside the outline goes too
    for y in range(318, 420):
        for x in range(150, 362):
            r, g, b, al = px[x, y]
            if al and min(r, g, b) > 205: px[x, y] = (255, 255, 255, 0)
    return out.crop((150, 155, 360, 420))


def colour_icon(a):
    im = Image.new('RGBA', (192, 192), a['ground'] + (255,)); c = crest(); h = 150; c = c.resize((round(c.width * h / c.height), h), Image.LANCZOS)
    x, y = (192 - c.width) // 2, 21
    if a['ground'] == NAVY:   # the console: the crest on a white plate
        ImageDraw.Draw(im).rounded_rectangle((22, 12, 170, 180), 18, fill=WHITE + (255,))
    im.alpha_composite(c, (x, y)); return im.convert('RGB')


def outline_icon(a):
    """White on clear, as Teams asks: an open book; the console's has a tick."""
    s = 8; im = Image.new('RGBA', (32 * s, 32 * s), (255, 255, 255, 0)); d = ImageDraw.Draw(im); w = 2 * s; ink = (255, 255, 255, 255)
    p = lambda *q: [(x * s, y * s) for x, y in q]
    d.line(p((16, 9), (12, 7), (4, 7), (4, 24), (12, 24), (16, 26), (20, 24), (28, 24), (28, 7), (20, 7), (16, 9)), fill=ink, width=w, joint='curve')
    d.line(p((16, 9), (16, 26)), fill=ink, width=w)
    if a['entity'] == 'console': d.line(p((19.5, 15.5), (22, 18), (25.5, 12.5)), fill=ink, width=w, joint='curve')
    else: d.line(p((7.5, 12), (12, 12)), fill=ink, width=w); d.line(p((7.5, 17), (12, 17)), fill=ink, width=w)
    small = im.resize((32, 32), Image.LANCZOS); alpha = small.getchannel('A'); out = Image.new('RGBA', (32, 32), (255, 255, 255, 0)); out.putalpha(alpha); return out


def png(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()


for key, a in APPS.items():
    files = {'manifest.json': (json.dumps(manifest(a), indent=2, ensure_ascii=False) + '\n').encode(), 'color.png': png(colour_icon(a)), 'outline.png': png(outline_icon(a))}
    folder = HERE / key; folder.mkdir(exist_ok=True)
    for n, data in files.items(): (folder / n).write_bytes(data)
    with zipfile.ZipFile(HERE / f'e21cclog_{key}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for n, data in files.items():
            i = zipfile.ZipInfo(n, (2026, 12, 28, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; z.writestr(i, data)
    print(key, {n: len(d) for n, d in files.items()})
