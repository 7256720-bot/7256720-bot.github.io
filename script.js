/* Rong Shi Portfolio V4 — progressive enhancement only. Vanilla JS, no external dependencies. */
(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prettyNumber = n => String(n).padStart(2, '0');

  // Filter & grid/list, preserving usable pages when JS is disabled.
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.work-card')];
  const gallery = document.getElementById('gallery');
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const countNode = document.querySelector('.work-section .section-line sup');
  const update = fn => {
    if (!reduceMotion.matches && 'startViewTransition' in document) {
      document.startViewTransition(fn);
    } else {
      fn();
    }
  };
  const alignRows = () => {
    if (!gallery || !gallery.querySelector('[data-residency]')) return;
    const visible = cards.filter(card => !card.hidden);
    visible.forEach((card, i) => {
      const partner = visible[i % 2 ? i - 1 : i + 1];
      card.classList.toggle('residency-row', !!partner && partner.hasAttribute('data-residency'));
    });
  };
  alignRows();
  filters.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.classList.contains('selected')));
    btn.addEventListener('click', () => {
      filters.forEach(b => {
        const active = b === btn;
        b.classList.toggle('selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      const tag = btn.dataset.filter;
      cards.forEach(card => { card.hidden = tag !== 'All' && card.dataset.kind !== tag &&
        !(tag === 'Space' && card.dataset.residency === 'space'); });
      alignRows();
      if (countNode) countNode.textContent = prettyNumber(cards.filter(c => !c.hidden).length);
    });
  });
  viewButtons.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.classList.contains('selected')));
    btn.addEventListener('click', () => {
      update(() => {
        viewButtons.forEach(b => {
          b.classList.toggle('selected', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        if (gallery) gallery.classList.toggle('list', btn.dataset.view === 'list');
      });
    });
  });

  // The actual making-process images are the secondary visual; no stock media.
  const previews = {
    'Symphony of the Cosmos': 'sym-gallery-1.webp',
    'Breathing Light': 'breathing-gallery-2.webp',
    'Future People': 'future-gallery-2.webp',
    'Cycle': 'cycle-gallery-1.webp',
    'Participatory Ocean Design': 'ocean-gallery-1.webp',
    'G Minor Universe': 'gminor-gallery-1.webp'
  };
  cards.forEach(card => {
    const media = card.querySelector('.work-media');
    const source = previews[card.dataset.title];
    if (!media || !source) return;
    const img = document.createElement('img');
    img.src = `assets/${source}`;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.className = 'preview-img';
    img.loading = 'lazy';
    img.decoding = 'async';
    media.append(img);
  });

  // Minimal entrance animation; never hides content or blocks reading.
  if (!reduceMotion.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
    const items = document.querySelectorAll('.work-card, .case-image, .detail-row, .pub-row, .inline-projects > a');
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        obs.unobserve(entry.target);
        entry.target.animate([
          { opacity: .67, transform: 'translateY(15px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 540, easing: 'cubic-bezier(.22,.75,.22,1)', fill: 'none' });
      });
    }, { rootMargin: '0px 0px 0px 0px', threshold: .1 });
    items.forEach(el => observer.observe(el));
  }

  // Tiny reading progress line on long-form case studies.
  if (document.querySelector('.case-page')) {
    const bar = document.createElement('div');
    bar.className = 'case-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);
    let scheduled = false;
    const redraw = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const proportion = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${proportion})`;
      scheduled = false;
    };
    const onScroll = () => {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(redraw);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    redraw();
  }

  // Accessible full-screen image viewing on every project detail page.
  const photos = [...document.querySelectorAll('.case-hero img, .case-image img')];
  if (!photos.length || !('HTMLDialogElement' in window)) return;
  const labels = photos.map((photo, i) => {
    const caption = photo.closest('figure')?.querySelector('figcaption')?.textContent?.trim();
    return caption || photo.alt || `Project image ${i + 1}`;
  });
  const dialog = document.createElement('dialog');
  dialog.className = 'project-lightbox';
  dialog.setAttribute('aria-label', 'Project image viewer');
  dialog.innerHTML = `
    <div class="lb-frame">
      <div class="lb-head"><span class="lb-label">PROJECT IMAGE VIEWER</span><button class="lb-close" type="button" aria-label="Close image viewer">Close ×</button></div>
      <div class="lb-display">
        <button class="lb-nav lb-prev" type="button" aria-label="Previous image">‹</button>
        <img class="lb-image" alt="">
        <button class="lb-nav lb-next" type="button" aria-label="Next image">›</button>
      </div>
      <div class="lb-meta"><span class="lb-caption"></span><span class="lb-instructions">← → Navigate · Esc Close</span><span class="lb-index" aria-live="polite"></span></div>
      <div class="lb-thumbnail-strip" aria-label="Image thumbnails"></div>
    </div>`;
  document.body.append(dialog);
  const display = dialog.querySelector('.lb-image');
  const caption = dialog.querySelector('.lb-caption');
  const indexLabel = dialog.querySelector('.lb-index');
  const thumbs = dialog.querySelector('.lb-thumbnail-strip');
  const thumbButtons = photos.map((photo, i) => {
    const button = document.createElement('button');
    button.className = 'lb-thumb';
    button.type = 'button';
    button.setAttribute('aria-label', `Show image ${i + 1}`);
    const thumb = document.createElement('img');
    thumb.src = photo.getAttribute('src');
    thumb.alt = '';
    thumb.loading = 'lazy';
    button.append(thumb);
    button.addEventListener('click', () => show(i));
    thumbs.append(button);
    return button;
  });
  let active = 0;
  let opener = null;
  function show(i) {
    active = (i + photos.length) % photos.length;
    display.src = photos[active].getAttribute('src');
    display.alt = photos[active].alt || labels[active];
    caption.textContent = labels[active];
    indexLabel.textContent = `${prettyNumber(active + 1)} / ${prettyNumber(photos.length)}`;
    thumbButtons.forEach((button, j) => button.setAttribute('aria-current', String(j === active)));
    thumbButtons[active].scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  }
  photos.forEach((photo, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zoom-trigger';
    btn.setAttribute('aria-label', `View image ${i + 1} of ${photos.length} larger: ${labels[i]}`);
    photo.parentNode.insertBefore(btn, photo);
    btn.append(photo);
    const hint = document.createElement('span');
    hint.className = 'zoom-cue';
    hint.textContent = '↗ Expand';
    hint.setAttribute('aria-hidden', 'true');
    btn.append(hint);
    btn.addEventListener('click', () => {
      opener = btn;
      show(i);
      dialog.showModal();
      dialog.querySelector('.lb-close').focus();
    });
  });
  dialog.querySelector('.lb-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lb-prev').addEventListener('click', () => show(active - 1));
  dialog.querySelector('.lb-next').addEventListener('click', () => show(active + 1));
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(active + 1); }
  });
  dialog.addEventListener('close', () => { opener?.focus(); });
  let startX = null;
  dialog.querySelector('.lb-display').addEventListener('touchstart', e => { startX = e.changedTouches[0].clientX; }, { passive: true });
  dialog.querySelector('.lb-display').addEventListener('touchend', e => {
    if (startX === null) return;
    const delta = e.changedTouches[0].clientX - startX;
    if (Math.abs(delta) > 55) show(active + (delta > 0 ? -1 : 1));
    startX = null;
  }, { passive: true });
})();
