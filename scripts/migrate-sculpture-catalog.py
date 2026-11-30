"""Extract already-published photographs without recompression or new disclosure."""
import base64
import html
import json
import re
from pathlib import Path

ROOT = Path('sculptures')
DATA = re.compile(r'data:image/webp;base64,([A-Za-z0-9+/=]+)')
PUBLIC = 'https://badriberoo.github.io/sculptures/'

def write_image(path, data):
    raw = base64.b64decode(data, validate=True)
    if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
        raise ValueError(f'Invalid WebP: {path}')
    dest = ROOT / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(raw)
    assert dest.read_bytes() == raw
    return path

def metadata(doc, title, url, cover):
    title = html.escape(title, quote=True)
    return doc.replace('</head>', f'<meta name="description" content="{title} — ქანდაკებების ფოტოგალერეა"><link rel="canonical" href="{url}"><meta property="og:title" content="{title}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{PUBLIC}{cover}"><link rel="icon" href="favicon.svg" type="image/svg+xml"><script src="catalog.js" defer></script></head>', 1)

def main():
    home = ROOT / 'index.html'
    index = home.read_text(encoding='utf-8')
    if not DATA.search(index):
        raise RuntimeError('Expected original embedded gallery; refusing a repeated migration')
    items = {}
    for path in sorted(ROOT.glob('work-*.html')):
        n = int(path.stem.split('-')[1])
        doc = path.read_text(encoding='utf-8')
        title = html.unescape(re.search(r'<header class="bar">.*?<h2>(.*?)</h2>', doc, re.S)[1])
        photos = []
        def photo(match):
            name = f'assets/work-{n}/{len(photos)+1}.webp'
            photos.append(write_image(name, match[1]))
            return name
        doc = DATA.sub(photo, doc)
        assert photos, path
        items[n] = {'id': n, 'title': title, 'page': path.name, 'photos': photos}
        doc = metadata(doc, title, PUBLIC + path.name, photos[0])
        doc = re.sub(r'(<figure>)(<img\b[^>]+>)', r'\1<button type="button" class="photo-zoom" aria-label="ფოტოს გადიდება">\2</button>', doc)
        path.write_text(doc, encoding='utf-8')
    assert len(items) == 64 and sum(len(i['photos']) for i in items.values()) == 220
    covers = []
    def cover(match):
        name = f'assets/covers/{len(covers)}.webp'
        covers.append(write_image(name, match[1]))
        return name
    index = DATA.sub(cover, index)
    categories = []
    for m in re.finditer(r'<section class="category" id="(cat-\d+)">.*?<h3>(.*?)</h3>(.*?)</section>', index, re.S):
        catid, label, content = m.groups()
        category = {'id': catid, 'title': html.unescape(label), 'works': []}
        for card in re.finditer(r'<a class="card" id="work-(\d+)"[^>]+>.*?<img[^>]*src="([^"]+)"[^>]*>.*?<strong>(.*?)</strong>.*?<small>(\d+) ფოტო</small>', content, re.S):
            n, path, title, count = card.groups()
            item = items[int(n)]
            assert item['title'] == html.unescape(title), (item, title)
            assert len(item['photos']) == int(count), item
            item['cover'] = path
            category['works'].append(item)
        categories.append(category)
    assert len(covers) == 65 and len(categories) == 8
    assert sorted(i['id'] for c in categories for i in c['works']) == sorted(items)
    controls = '''<div class="catalog-controls" role="search"><label for="catalog-search">ნამუშევრის ძიება<input id="catalog-search" type="search" placeholder="მაგ. ანგელოზი" autocomplete="off"></label><label for="catalog-category">კატეგორია<select id="catalog-category"><option value="">ყველა კატეგორია</option>'''
    controls += ''.join(f'<option value="{c["id"]}">{html.escape(c["title"])}</option>' for c in categories)
    controls += '</select></label><button type="button" id="catalog-reset">გასუფთავება</button></div><p id="catalog-results" aria-live="polite"></p>'
    index = index.replace('</nav>', '</nav>' + controls, 1)
    index = metadata(index, 'ქანდაკებების კატალოგი', PUBLIC, covers[0])
    home.write_text(index, encoding='utf-8')
    (ROOT / 'catalog.json').write_text(json.dumps({'photoCount':220,'categories': categories}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    for path in [home, *ROOT.glob('work-*.html')]:
        doc = path.read_text(encoding='utf-8')
        assert not DATA.search(doc), path
        for asset in re.findall(r'(?:src|href)="(assets/[^"#]+)"', doc):
            assert (ROOT / asset).is_file(), (path, asset)
    print(f'Validated {len(items)} work pages, 220 full photographs, {len(covers)} covers and 8 categories.')

if __name__ == '__main__':
    main()
