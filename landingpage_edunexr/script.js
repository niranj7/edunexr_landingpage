const stage = document.querySelector('#floatStage');
const cards = [...document.querySelectorAll('.learning-card')];
let zoomAnimation;
let zoomLayer;

function zoomIntoCard(card) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect = card.getBoundingClientRect();
  const zoomCard = card.cloneNode(true);
  const targetWidth = Math.min(390, window.innerWidth - 48);
  const targetHeight = targetWidth * (rect.height / rect.width);
  const targetLeft = (window.innerWidth - targetWidth) / 2;
  const targetTop = Math.max(24, (window.innerHeight - targetHeight) / 2);

  zoomLayer?.remove();
  zoomLayer = document.createElement('div');
  zoomLayer.className = 'book-zoom-layer';
  zoomLayer.setAttribute('aria-label', 'Close enlarged book');
  zoomLayer.addEventListener('click', closeBookZoom, { once: true });
  zoomCard.className = `${card.className} card-zoom-clone`;
  zoomCard.setAttribute('aria-hidden', 'true');
  zoomCard.tabIndex = -1;
  Object.assign(zoomCard.style, {
    left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    background: getComputedStyle(card).backgroundColor, color: getComputedStyle(card).color,
    transform: getComputedStyle(card).transform
  });
  zoomLayer.appendChild(zoomCard);
  document.body.appendChild(zoomLayer);

  if (reduceMotion) {
    Object.assign(zoomCard.style, { left: `${targetLeft}px`, top: `${targetTop}px`, width: `${targetWidth}px`, height: `${targetHeight}px`, transform: 'rotate(0deg)' });
    return;
  }

  zoomAnimation?.cancel();
  zoomAnimation = zoomCard.animate([
    { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, transform: getComputedStyle(card).transform },
    { left: `${targetLeft}px`, top: `${targetTop}px`, width: `${targetWidth}px`, height: `${targetHeight}px`, transform: 'rotate(0deg)' }
  ], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
}

function closeBookZoom() {
  if (!zoomLayer) return;
  const layer = zoomLayer;
  const zoomCard = layer.querySelector('.card-zoom-clone');
  if (zoomCard && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const current = zoomCard.getBoundingClientRect();
    const startLeft = parseFloat(zoomCard.style.left);
    const startTop = parseFloat(zoomCard.style.top);
    const startWidth = parseFloat(zoomCard.style.width);
    const startHeight = parseFloat(zoomCard.style.height);
    zoomAnimation?.cancel();
    zoomCard.animate([
      { left: `${current.left}px`, top: `${current.top}px`, width: `${current.width}px`, height: `${current.height}px`, transform: 'rotate(0deg)' },
      { left: `${startLeft}px`, top: `${startTop}px`, width: `${startWidth}px`, height: `${startHeight}px`, transform: getComputedStyle(zoomCard).transform }
    ], { duration: 360, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    window.setTimeout(() => layer.remove(), 360);
  } else {
    layer.remove();
  }
  zoomLayer = null;
}

// Gentle independent float motion; card positions remain responsive through CSS.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  cards.forEach((card, index) => {
    const amplitude = 5 + (index % 3) * 2;
    const speed = 0.00065 + index * 0.00008;
    const phase = index * 1.7;
    function float(time) {
      if (!card.matches(':hover') && !card.classList.contains('dragging')) {
        const y = Math.sin(time * speed + phase) * amplitude;
        const r = Math.sin(time * speed * .7 + phase) * 1.5;
        card.style.translate = `0 ${y}px`;
        card.style.rotate = `${r}deg`;
      }
      requestAnimationFrame(float);
    }
    requestAnimationFrame(float);
  });
}

cards.forEach(card => {
  card.addEventListener('click', () => {
    zoomIntoCard(card);
  });
  // Pointer drag for desktop/tablet. Touch devices retain natural page scrolling.
  let startX = 0, startY = 0, originX = 0, originY = 0, dragging = false;
  card.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    dragging = true; card.classList.add('dragging'); card.setPointerCapture(e.pointerId);
    const rect = card.getBoundingClientRect();
    const parent = stage.getBoundingClientRect();
    startX = e.clientX; startY = e.clientY;
    originX = rect.left - parent.left; originY = rect.top - parent.top;
    card.dataset.dragged = '0';
  });
  card.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) card.dataset.dragged = '1';
    card.style.left = `${originX + dx}px`; card.style.top = `${originY + dy}px`;
    card.style.right = 'auto'; card.style.bottom = 'auto';
  });
  const endDrag = () => { dragging = false; card.classList.remove('dragging'); };
  card.addEventListener('pointerup', endDrag); card.addEventListener('pointercancel', endDrag);
  card.addEventListener('click', e => { if (card.dataset.dragged === '1') { e.stopImmediatePropagation(); card.dataset.dragged = '0'; } }, true);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBookZoom(); });

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? '×' : '☰';
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.textContent = '☰';
}));


// Scroll-triggered reveals across the landing page.
const revealTargets = document.querySelectorAll(
  '.intro, .how-section, .community-section, .closing, .intro-grid, .steps article, .community-grid'
);
revealTargets.forEach(el => el.classList.add('reveal'));
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealTargets.forEach(el => revealObserver.observe(el));
} else {
  revealTargets.forEach(el => el.classList.add('is-visible'));
}


// Full-screen vertical Learn · Teach · Earn sequence. Scrolling moves one
// oversized word upward and brings the next word into view.
const manifesto = document.querySelector('.manifesto');
if (manifesto && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const updateManifestoWords = () => {
    const rect = manifesto.getBoundingClientRect();
    const scrollDistance = Math.max(1, rect.height - window.innerHeight);
    const progress = Math.min(1, Math.max(0, -rect.top / scrollDistance));
    manifesto.dataset.step = progress < .34 ? '0' : progress < .67 ? '1' : '2';
  };
  window.addEventListener('scroll', updateManifestoWords, { passive: true });
  window.addEventListener('resize', updateManifestoWords);
  updateManifestoWords();
} else if (manifesto) {
  manifesto.dataset.step = '0';
}
