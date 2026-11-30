(() => {
  'use strict';
  const search = document.querySelector('#catalog-search');
  const category = document.querySelector('#catalog-category');
  const results = document.querySelector('#catalog-results');
  const sections = [...document.querySelectorAll('.category')];
  const normalize = value => value.normalize('NFC').toLocaleLowerCase('ka').trim();
  if (search && category && results) {
    const filter = () => {
      const query = normalize(search.value);
      let total = 0;
      for (const section of sections) {
        const allowed = !category.value || category.value === section.id;
        let count = 0;
        for (const card of section.querySelectorAll('.card')) {
          const haystack = normalize(`${card.querySelector('strong').textContent} ${section.querySelector('h3').textContent}`);
          const show = allowed && query.split(/\s+/).every(term => haystack.includes(term));
          card.hidden = !show;
          if (show) count++;
        }
        section.hidden = !count;
        total += count;
      }
      results.textContent = total ? `${total} ნამუშევარი` : 'ნამუშევარი ვერ მოიძებნა';
    };
    search.addEventListener('input', filter);
    category.addEventListener('change', filter);
    document.querySelector('#catalog-reset').addEventListener('click', () => { search.value = ''; category.value = ''; filter(); search.focus(); });
    for (const link of document.querySelectorAll('.catnav a')) link.addEventListener('click', () => { search.value = ''; category.value = ''; filter(); });
    filter();
  }
  const buttons = [...document.querySelectorAll('.photo-zoom')];
  if (!buttons.length || !('HTMLDialogElement' in window)) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'ფოტოგალერეა');
  dialog.innerHTML = '<button type="button" class="lightbox-close" aria-label="დახურვა">×</button><button type="button" class="lightbox-prev" aria-label="წინა ფოტო">‹</button><img alt=""><button type="button" class="lightbox-next" aria-label="შემდეგი ფოტო">›</button><p aria-live="polite"></p>';
  document.body.append(dialog);
  let current = 0;
  const render = () => {
    const source = buttons[current].querySelector('img');
    const image = dialog.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    dialog.querySelector('p').textContent = `${current + 1} / ${buttons.length}`;
  };
  const move = delta => { current = (current + delta + buttons.length) % buttons.length; render(); };
  buttons.forEach((button, i) => button.addEventListener('click', () => { current = i; render(); dialog.showModal(); }));
  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-prev').addEventListener('click', () => move(-1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => move(1));
  dialog.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => buttons[current].focus());
  if (buttons.length === 1) { dialog.querySelector('.lightbox-prev').hidden = true; dialog.querySelector('.lightbox-next').hidden = true; }
})();


(() => {
  const cards = document.querySelectorAll('a.card');
  if (!cards.length || !window.HTMLDialogElement) return;
  const gallery = document.createElement('dialog');
  gallery.className = 'work-gallery';
  gallery.setAttribute('aria-labelledby', 'work-title');
  gallery.innerHTML = '<header><h2 id="work-title"></h2><button type="button" aria-label="დახურვა" autofocus>×</button></header><div class="work-photos"></div>';
  const zoom = document.createElement('dialog');
  zoom.className = 'work-zoom';
  zoom.setAttribute('aria-label', 'გადიდებული ფოტო');
  zoom.innerHTML = '<img alt=""><button type="button" aria-label="ფოტოებზე დაბრუნება" autofocus>×</button>';
  document.body.append(gallery, zoom);
  for (const dialog of [gallery, zoom]) {
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }
  const grid = gallery.querySelector('.work-photos');
  let catalog;
  function getCatalog() {
    if (!catalog) catalog = fetch('catalog.json').then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(data => new Map(data.categories.flatMap(group => group.works.map(work => ['work-' + work.id, work])))).catch(error => {
      catalog = null;
      throw error;
    });
    return catalog;
  }
  let request = 0;
  cards.forEach(card => card.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    const current = ++request;
    gallery.querySelector('h2').textContent = card.querySelector('strong').textContent;
    gallery.style.setProperty('--frame-radius', getComputedStyle(card).borderRadius);
    gallery.style.setProperty('--image-radius', getComputedStyle(card.querySelector('img')).borderRadius);
    grid.textContent = 'იტვირთება…';
    gallery.showModal();
    try {
      const works = await getCatalog();
      if (current !== request || !gallery.open) return;
      const work = works.get(card.id);
      const tiles = work.photos.map((src, index) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        const img = new Image();
        img.alt = work.title + ' · ' + (index + 1);
        img.src = src;
        tile.append(img);
        tile.onclick = () => {
          const full = zoom.querySelector('img');
          full.src = img.src;
          full.alt = img.alt;
          zoom.style.setProperty('--image-radius', getComputedStyle(img).borderRadius);
          zoom.showModal();
        };
        return tile;
      });
      grid.replaceChildren(...tiles);
    } catch {
      const fallback = document.createElement('a');
      fallback.href = card.href;
      fallback.textContent = 'ფოტოების ცალკე გვერდზე ნახვა';
      grid.replaceChildren(fallback);
    }
  }));
})();
