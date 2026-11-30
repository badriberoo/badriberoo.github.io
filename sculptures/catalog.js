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
