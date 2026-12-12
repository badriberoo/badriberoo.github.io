(() => {
  'use strict';
  const select = selector => document.querySelector(selector);
  const cards = [...document.querySelectorAll('a.card')];
  const search = select('#catalog-search');
  const category = select('#catalog-category');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const normalize = text => text.normalize('NFC').toLocaleLowerCase('ka').trim();

  if (search) {
    const groups = [...document.querySelectorAll('.category')].map(section => ({
      section,
      works: [...section.querySelectorAll('.card')].map(card => ({
        card,
        text: normalize(card.querySelector('strong').textContent + ' ' + section.querySelector('h3').textContent)
      }))
    }));
    const filter = () => {
      let total = 0;
      const terms = normalize(search.value).split(/\s+/);
      for (const {section, works} of groups) {
        const allowed = !category.value || category.value === section.id;
        let count = 0;
        for (const {card, text} of works) {
          card.hidden = !allowed || !terms.every(term => text.includes(term));
          if (!card.hidden) count++;
        }
        section.hidden = !count;
        total += count;
      }
      select('#catalog-results').textContent = total;
      select('.empty').hidden = total > 0;
    };
    search.addEventListener('input', filter);
    category.addEventListener('change', filter);
    select('#catalog-reset').onclick = () => {
      search.value = category.value = '';
      filter();
      search.focus();
    };
    select('.find').onclick = () => {
      search.focus({preventScroll:true});
      select('#categories').scrollIntoView();
    };
    filter();

    const featured = [15, 6, 18, 14].map(id => select('#work-' + id)).filter(Boolean);
    const feature = select('.feature');
    let current = 0;
    const switchWork = delta => {
      current = (current + delta + featured.length) % featured.length;
      const card = featured[current];
      const img = feature.querySelector('img');
      img.alt = card.querySelector('strong').textContent;
      img.src = 'assets/' + card.id + '/1.webp';
      feature.href = card.href;
      select('.position').textContent = (current + 1) + ' / ' + featured.length;
      if (!reduced.matches) img.animate([{opacity:.45}, {opacity:1}], {duration:320});
    };
    select('.slider .prev').onclick = () => switchWork(-1);
    select('.slider .next').onclick = () => switchWork(1);
  }

  if (!window.HTMLDialogElement) return;
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-labelledby', 'work-title');
  viewer.innerHTML = `
    <div class="viewer-head">
      <h2 id="work-title"></h2>
      <span class="count" aria-live="polite"></span>
      <button autofocus class="icon close" aria-label="დახურვა"></button>
    </div>
    <div class="stage">
      <button class="icon prev" aria-label="წინა ფოტო"><span class="arrow left"></span></button>
      <img class="large" tabindex="0" role="button" aria-label="ფოტოს გადიდება" alt="">
      <button class="icon next" aria-label="შემდეგი ფოტო"><span class="arrow"></span></button>
    </div>
    <div class="thumbs" role="group" aria-label="ფოტოები"></div>`;
  document.body.append(viewer);
  const stage = viewer.querySelector('.stage');
  const photo = viewer.querySelector('.large');
  const thumbs = viewer.querySelector('.thumbs');
  const close = viewer.querySelector('.close');
  const prev = viewer.querySelector('.prev');
  const next = viewer.querySelector('.next');
  const count = viewer.querySelector('.count');
  const title = viewer.querySelector('h2');
  let photos = [];
  let index = 0;
  let opener;
  const expand = active => {
    viewer.classList.toggle('expanded', active);
    photo.setAttribute('aria-label', active ? 'ფოტოს შემცირება' : 'ფოტოს გადიდება');
    close.setAttribute('aria-label', active ? 'გალერეაში დაბრუნება' : 'დახურვა');
  };
  const show = number => {
    index = (number + photos.length) % photos.length;
    photo.src = photos[index];
    photo.alt = title.textContent + ' · ' + (index + 1);
    count.textContent = (index + 1) + ' / ' + photos.length;
    if (!reduced.matches) photo.animate([{opacity:.5}, {opacity:1}], {duration:180});
    for (const [i, button] of [...thumbs.children].entries()) {
      button.setAttribute('aria-current', String(i === index));
    }
    const item = thumbs.children[index];
    if (item) thumbs.scrollLeft = item.offsetLeft - thumbs.offsetLeft - (thumbs.clientWidth - item.offsetWidth) / 2;
  };
  const openWork = (trigger, name, sources, start = 0) => {
    opener = trigger;
    title.textContent = name;
    photos = sources;
    const single = photos.length === 1;
    prev.hidden = next.hidden = thumbs.hidden = count.hidden = single;
    thumbs.replaceChildren();
    if (!single) photos.forEach((url, i) => {
      const button = document.createElement('button');
      const thumbnail = new Image();
      button.setAttribute('aria-label', 'ფოტო ' + (i + 1));
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.src = url;
      button.append(thumbnail);
      button.onclick = () => show(i);
      thumbs.append(button);
    });
    expand(false);
    viewer.showModal();
    show(start);
    history.pushState({...history.state, sculptureViewer:true}, '', location.href);
  };
  const dismiss = () => {
    if (viewer.classList.contains('expanded')) {
      expand(false);
      photo.focus({preventScroll:true});
    } else if (history.state?.sculptureViewer) {
      history.back();
    } else viewer.close();
  };
  window.addEventListener('popstate', () => {
    if (viewer.open) viewer.close();
  });
  viewer.onclose = () => opener?.focus({preventScroll:true});
  viewer.oncancel = event => {
    event.preventDefault();
    dismiss();
  };
  close.onclick = dismiss;
  viewer.onclick = event => {
    if ([viewer, stage, thumbs].includes(event.target)) dismiss();
  };
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
    if (event.target === photo && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      photo.click();
    }
  };
  let touch;
  let lastSwipe = -Infinity;
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  stage.addEventListener('touchend', event => {
    if (!touch || photos.length < 2) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.4 * Math.abs(end.clientY - touch.clientY)) {
      show(index + (dx < 0 ? 1 : -1));
      lastSwipe = performance.now();
    }
    touch = null;
  }, {passive:true});
  photo.onclick = () => {
    if (performance.now() - lastSwipe > 350) expand(!viewer.classList.contains('expanded'));
  };
  const standalone = [...document.querySelectorAll('.photo-zoom')];
  standalone.forEach((button, i) => {
    button.onclick = () => openWork(button, select('.bar h2').textContent,
      standalone.map(item => item.querySelector('img').src), i);
  });
  // The static cards and sync script share the same numbered photo paths.
  for (const link of document.querySelectorAll('a.card, a.feature')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const card = link.id ? link : cards.find(item => item.href === link.href);
      if (!card) return;
      const size = parseInt(card.querySelector('small').textContent, 10);
      if (!size) return;
      event.preventDefault();
      const sources = Array.from({length:size}, (_, i) => 'assets/' + card.id + '/' + (i + 1) + '.webp?v=4');
      openWork(link, card.querySelector('strong').textContent, sources);
    });
  }
})();
