(() => {
  'use strict';
  const select = selector => document.querySelector(selector);
  const cards = [...document.querySelectorAll('a.card')];
  const search = select('#catalog-search');
  const category = select('#catalog-category');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const normalize = text => text.normalize('NFC').toLowerCase().trim();

  // Browsers may skip Georgian case conversion in CSS. Keep generated pages consistent too.
  for (const heading of document.querySelectorAll('h1, h2, h3, .caption strong')) {
    for (const node of heading.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) node.data = node.data.toUpperCase();
    }
  }

  const nav = select('#site-nav');
  if (nav && !nav.querySelector('a[href="shop.html"]')) nav.firstElementChild.insertAdjacentHTML('afterend','<a href="shop.html">მაღაზია</a>');
  const toggle = select('.menu-toggle');
  if (toggle) {
    const menu = select('#site-nav');
    const hide = () => toggle.setAttribute('aria-expanded','false');
    toggle.hidden = false;
    toggle.onclick = () => {
      const opening = toggle.getAttribute('aria-expanded') === 'false';
      toggle.setAttribute('aria-expanded', String(opening));
      if (opening) menu.querySelector('a').focus({preventScroll:true});
    };
    menu.onclick = hide;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        hide();
        toggle.focus();
      }
    });
    const outside = e => {
      if (!menu.contains(e.target) && !toggle.contains(e.target)) hide();
    };
    document.addEventListener('click',outside);
    document.addEventListener('focusin', outside);
    matchMedia('(max-width:960px)').addEventListener('change', hide);
  }

  if (search) {
    const picker = select('.filter');
    const trigger = select('.category-trigger');
    const menu = select('#category-menu');
    const options = [...category.options].map((option, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'option');
      item.tabIndex = -1;
      item.textContent = option.textContent;
      item.onclick = () => {
        category.selectedIndex = i;
        closeMenu(true);
        filter();
      };
      menu.append(item);
      return item;
    });
    category.hidden = true;
    trigger.hidden = false;

    function closeMenu(restoreFocus = false) {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({preventScroll:true});
    }
    function positionMenu() {
      if (menu.hidden) return;
      const rect = picker.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 18;
      const above = rect.top - 18;
      const upwards = below < menu.scrollHeight && above > below;
      menu.classList.toggle('above', upwards);
      menu.style.maxHeight = Math.max(100, upwards ? above : below) + 'px';
    }
    function openMenu() {
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      positionMenu();
      const selected = options[category.selectedIndex];
      selected.focus({preventScroll:true});
      menu.scrollTop = selected.offsetTop - (menu.clientHeight - selected.offsetHeight) / 2;
    }
    trigger.onclick = () => menu.hidden ? openMenu() : closeMenu();
    trigger.onkeydown = event => {
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
    };
    menu.onkeydown = event => {
      const current = options.indexOf(event.target);
      const last = options.length - 1;
      const target = {ArrowDown:current === last ? 0 : current + 1,
        ArrowUp:current === 0 ? last : current - 1, Home:0, End:last}[event.key];
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      } else if (Number.isInteger(target)) {
        event.preventDefault();
        options[target].focus({preventScroll:true});
        options[target].scrollIntoView({block:'nearest', behavior:'instant'});
      }
    };
    document.addEventListener('pointerdown', event => {
      if (!picker.contains(event.target)) closeMenu();
    });
    picker.addEventListener('focusout', event => {
      if (event.relatedTarget && !picker.contains(event.relatedTarget)) closeMenu();
    });
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', positionMenu, {passive:true});

    const groups = [...document.querySelectorAll('.category')].map(section => ({
      section,
      works: [...section.querySelectorAll('.card')].map(card => ({
        card,
        text: normalize(card.querySelector('.caption').textContent + ' ' + section.querySelector('h3').textContent)
      }))
    }));
    const filter = () => {
      const label = category.selectedOptions[0].textContent;
      trigger.querySelector('span').textContent = label;
      trigger.setAttribute('aria-label', 'კატეგორია, ' + label);
      options.forEach((button, i) => button.setAttribute('aria-selected', String(i === category.selectedIndex)));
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
    filter();

    const featured = [15, 6, 18, 14].map(id => select('#work-' + id)).filter(Boolean);
    const feature = select('.feature');
    let current = 0;
    const switchWork = delta => {
      current = (current + delta + featured.length) % featured.length;
      const card = featured[current];
      const img = new Image();
      feature.querySelector('img').replaceWith(img);
      img.alt = card.querySelector('strong').textContent;
      img.src = card.dataset.photo || 'assets/' + card.id + '/1.webp';
      feature.href = card.href;
      select('.position').textContent = String(current+1).padStart(2,'0') + ' / ' + String(featured.length).padStart(2,'0');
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
      <button class="copy" aria-label="ნამუშევრის ბმულის კოპირება" title="ნამუშევრის ბმულის კოპირება">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="M10 13.5a4.7 4.7 0 0 0 6.8 0l3.5-3.5a4.7 4.7 0 0 0-6.7-6.7l-2.1 2.1M14 10.5a4.7 4.7 0 0 0-6.8 0L3.7 14a4.7 4.7 0 0 0 6.7 6.7l2.1-2.1"/></svg>
      </button>
      <span class="copy-status" role="status"></span>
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
  let photo = viewer.querySelector('.large');
  const thumbs = viewer.querySelector('.thumbs');
  const close = viewer.querySelector('.close');
  const prev = viewer.querySelector('.prev');
  const next = viewer.querySelector('.next');
  const count = viewer.querySelector('.count');
  const title = viewer.querySelector('h2');
  let photos = [];
  let index = 0;
  let opener;
  const status = viewer.querySelector('.copy-status');
  let notice;
  viewer.querySelector('.copy').onclick = async () => {
    const target = opener.href || location.href;
    const url = new URL(target);
    url.hash = '';
    url.search = '';
    clearTimeout(notice);
    try {
      await navigator.clipboard.writeText(url.href);
      if (!viewer.open || target !== (opener.href || location.href)) return;
      status.textContent = 'ბმული დაკოპირდა';
      notice = setTimeout(() => status.textContent = '',2200);
    } catch {
      status.textContent = url.href;
    }
  };
  const expand = active => {
    status.textContent = '';
    viewer.classList.toggle('expanded', active);
    photo.setAttribute('aria-label', active ? 'ფოტოს შემცირება' : 'ფოტოს გადიდება');
    close.setAttribute('aria-label', active ? 'გალერეაში დაბრუნება' : 'დახურვა');
  };
  const show = number => {
    index = (number + photos.length) % photos.length;
    // A fresh image cannot paint the previous request while the next file loads.
    const image = new Image();
    image.className = 'large';
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', photo.getAttribute('aria-label'));
    image.alt = title.textContent + ' · ' + (index + 1);
    image.fetchPriority = 'high';
    image.onload = () => {
      if (image !== photo) return;
      stage.removeAttribute('aria-busy');
      if (!reduced.matches) image.animate([{opacity:0}, {opacity:1}], {duration:160});
    };
    image.onerror = () => {
      if (image !== photo) return;
      stage.removeAttribute('aria-busy');
      image.alt = 'ფოტო ვერ ჩაიტვირთა';
    };
    const focused = document.activeElement === photo;
    stage.setAttribute('aria-busy', 'true');
    photo.replaceWith(image);
    photo = image;
    image.src = photos[index];
    if (focused) image.focus({preventScroll:true});
    count.textContent = (index + 1) + ' / ' + photos.length;
    for (const [i, button] of [...thumbs.children].entries()) {
      button.setAttribute('aria-current', String(i === index));
    }
    const item = thumbs.children[index];
    if (item) thumbs.scrollLeft = item.offsetLeft - thumbs.offsetLeft - (thumbs.clientWidth - item.offsetWidth) / 2;
  };
  const openWork = (trigger, name, sources, start = 0, id = '') => {
    viewer.querySelector('.sale-info')?.remove();
    const sale = document.getElementById('sale-' + id)?.content.firstElementChild || document.querySelector('.standalone .sale-info');
    if (sale) viewer.append(sale.cloneNode(true));
    opener = trigger;
    lastSwipe = -Infinity;
    touch = null;
    title.textContent = name.toUpperCase();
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
  viewer.onclose = () => {
    if (viewer.open) return;
    photo.removeAttribute('src');
    photo.alt = '';
    thumbs.replaceChildren();
    opener?.focus({preventScroll:true});
  };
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
  stage.addEventListener('click', event => {
    if (event.target === photo && performance.now() - lastSwipe > 350) {
      expand(!viewer.classList.contains('expanded'));
    }
  });
  if (select('.standalone') && !select('.site-head')) {
    // Fallback for newly generated catalog pages.
    const bar = select('.bar');
    const brand = document.createElement('a');
    brand.className = 'brand';
    brand.href = './';
    brand.innerHTML = '<img src="taberi.svg" width="253" height="79" alt="TABERI Sculpture Atelier">';
    const order = document.createElement('a');
    order.className = 'pill';
    order.href = './#order';
    order.textContent = 'შეკვეთა';
    bar.prepend(brand);
    bar.append(order);
  }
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
      const sources = card.dataset.photo ? [card.dataset.photo] : Array.from({length:size}, (_, i) => 'assets/' + card.id + '/' + (i + 1) + '.webp?v=4');
      openWork(link, card.querySelector('strong').textContent, sources, 0, card.id);
    });
  }
})();
