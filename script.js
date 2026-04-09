// ── IMAGE BASE URL ───────────────────────────────────────
// Update this to your CDN/cloud storage URL when deploying.
// Example: 'https://pub-xxxx.r2.dev'
const IMAGE_BASE = 'https://res.cloudinary.com/dwourciez/image/upload';


// ── HERO SCROLL REVEAL ───────────────────────────────────
// Starts showing the sky/top of the image.
// As the user scrolls through the hero wrapper (220vh),
// the image shifts upward to reveal the person in the water.

(function () {
  const heroWrapper = document.querySelector('.hero-wrapper');
  const heroImg = document.querySelector('.hero-img');
  heroImg.src = `${IMAGE_BASE}/hero.jpg`;

  function updateHero() {
    const wrapperH = heroWrapper.offsetHeight;
    const viewportH = window.innerHeight;
    const scrollable = wrapperH - viewportH;         // total scrollable px in hero
    const scrolled = Math.min(window.scrollY, scrollable);
    const progress = scrolled / scrollable;           // 0 → 1

    // Image is 165vh tall inside a 100vh container → 65vh hidden below.
    // Shift from 0% → -39% to move from sky to person.
    const maxShift = -39;
    heroImg.style.transform = `translateY(${progress * maxShift}%)`;
  }

  window.addEventListener('scroll', updateHero, { passive: true });
  updateHero();
})();


// ── BUILD GRIDS ──────────────────────────────────────────
// Reads data-folder and data-count off each .grid element
// and injects <img> tags with lazy loading.

(function () {
  const grids = document.querySelectorAll('.grid');

  grids.forEach(grid => {
    const folder = grid.dataset.folder;
    const count = Number.parseInt(grid.dataset.count, 10);
    for (let i = 1; i <= count; i++) {
      const n = String(i).padStart(4, '0');
      const src = `${IMAGE_BASE}/${folder}/${folder}_${n}.jpg`;

      const item = document.createElement('div');
      item.className = 'grid-item';

      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';

      item.appendChild(img);
      grid.appendChild(item);
    }
  });
})();


// ── LIGHTBOX ─────────────────────────────────────────────

(function () {
  const lb      = document.getElementById('lightbox');
  const lbImg   = lb.querySelector('.lb-img');
  const lbPrev  = lb.querySelector('.lb-prev');
  const lbNext  = lb.querySelector('.lb-next');
  let images = [];
  let current = 0;

  function open(index) {
    images = Array.from(document.querySelectorAll('.grid-item img'));
    current = index;
    lbImg.src = images[current].src;
    lb.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('ready')));
    document.body.style.overflow = 'hidden';
    document.dispatchEvent(new CustomEvent('lb:open'));
  }

  function close() {
    lb.classList.remove('ready');
    setTimeout(() => lb.close(), 250);
    document.body.style.overflow = '';
    document.dispatchEvent(new CustomEvent('lb:close'));
  }

  function navigate(dir) {
    current = (current + dir + images.length) % images.length;
    lbImg.src = images[current].src;
  }

  // Open on grid image click
  document.querySelector('.portfolio').addEventListener('click', e => {
    const img = e.target.closest('.grid-item img');
    if (!img) return;
    const all = Array.from(document.querySelectorAll('.grid-item img'));
    open(all.indexOf(img));
  });

  // Close on backdrop click
  lb.addEventListener('click', e => {
    if (e.target === lb) close();
  });

  lbPrev.addEventListener('click', e => { e.stopPropagation(); navigate(-1); });
  lbNext.addEventListener('click', e => { e.stopPropagation(); navigate(1); });

  document.addEventListener('keydown', e => {
    if (!lb.open) return;
    if (e.key === 'Escape')      close();
    if (e.key === 'ArrowLeft')   navigate(-1);
    if (e.key === 'ArrowRight')  navigate(1);
  });
})();


// ── AUTOSCROLL ───────────────────────────────────────────

(function () {
  const btn = document.querySelector('.autoscroll-btn');
  const SPEED = 50; // pixels per second — constant regardless of frame rate
  let active = false;
  let rafId = null;
  let lastTime = null;

  function step(timestamp) {
    if (lastTime !== null) {
      window.scrollBy(0, SPEED * (timestamp - lastTime) / 1000);
    }
    lastTime = timestamp;
    rafId = requestAnimationFrame(step);
  }

  function stop() {
    if (!active) return;
    active = false;
    lastTime = null;
    cancelAnimationFrame(rafId);
    btn.classList.remove('active');
    document.body.classList.remove('autoscrolling');
  }

  btn.addEventListener('click', () => {
    if (active) {
      stop();
    } else {
      active = true;
      lastTime = null;
      btn.classList.add('active');
      document.body.classList.add('autoscrolling');
      rafId = requestAnimationFrame(step);
    }
  });

  // Pause when lightbox opens, resume when it closes
  document.addEventListener('lb:open', () => {
    lastTime = null;
    cancelAnimationFrame(rafId);
    document.body.classList.remove('autoscrolling');
  });

  document.addEventListener('lb:close', () => {
    if (active) {
      setTimeout(() => {
        document.body.classList.add('autoscrolling');
        lastTime = null;
        rafId = requestAnimationFrame(step);
      }, 260); // wait for dialog fade-out to finish
    }
  });

})();


// ── THEME TOGGLE ─────────────────────────────────────────

(function () {
  const btn = document.querySelector('.theme-toggle');
  const root = document.documentElement;

  const saved = localStorage.getItem('theme') || 'dark';
  if (saved === 'light') root.dataset.theme = 'light';

  btn.addEventListener('click', () => {
    const isLight = root.dataset.theme === 'light';
    if (isLight) {
      delete root.dataset.theme;
      localStorage.setItem('theme', 'dark');
    } else {
      root.dataset.theme = 'light';
      localStorage.setItem('theme', 'light');
    }
  });
})();


// ── SIDE NAV ─────────────────────────────────────────────
// Shows after the hero; highlights the active chapter on scroll.

(function () {
  const nav = document.querySelector('.side-nav');
  const navLinks = document.querySelectorAll('.side-nav a');
  const sections = document.querySelectorAll('.chapter');
  const heroWrapper = document.querySelector('.hero-wrapper');
  const themeToggle   = document.querySelector('.theme-toggle');
  const socialLinks   = document.querySelector('.social-links');
  const siteName      = document.querySelector('.site-name');
  const autoscrollBtn = document.querySelector('.autoscroll-btn');

  // Show UI only after the hero section clears the viewport
  const heroObserver = new IntersectionObserver(
    ([entry]) => {
      const show = !entry.isIntersecting;
      nav.classList.toggle('visible', show);
      themeToggle.classList.toggle('visible', show);
      socialLinks.classList.toggle('visible', show);
      siteName.classList.toggle('visible', show);
      autoscrollBtn.classList.toggle('visible', show);
    },
    { threshold: 0 }
  );
  heroObserver.observe(heroWrapper);

  // Highlight the active chapter
  const sectionObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { rootMargin: '-40% 0px -55% 0px' }
  );

  sections.forEach(s => sectionObserver.observe(s));
})();


// ── SCROLL-IN ANIMATION ──────────────────────────────────
// Fades grid items in as they enter the viewport.

(function () {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  // Observe items already in DOM and re-observe after grids are built.
  function observeAll() {
    document.querySelectorAll('.grid-item').forEach(item => observer.observe(item));
  }

  // Grids are built synchronously above, so this runs after.
  observeAll();
})();
