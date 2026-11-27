(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  const header = $('.site-header');
  const backTop = $('#back-top');
  const track = $('#track');
  const cards = $$('.film-card', track);

  let lenis = null;
  let activeCard = null;
  let isCaseAnimating = false;
  let isCaseOpen = false;
  let hideReticle = () => {};

  /* ---------- Lenis + GSAP ---------- */
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    if (!reduce && typeof Lenis !== 'undefined') {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }));
  const scrollToEl = (el) => scrollToY(el.getBoundingClientRect().top + window.scrollY);

  /* ---------- Header solid + Back to Top dopo hero ---------- */
  const menu = $('#menu');
  const syncBackTop = () => {
    if (!backTop) return;
    const show = window.scrollY > window.innerHeight * 0.7 && !menu.classList.contains('is-open') && !isCaseOpen;
    backTop.classList.toggle('is-visible', show);
  };
  const onScrollHeader = () => {
    header.classList.toggle('is-solid', window.scrollY > window.innerHeight * 0.6);
    syncBackTop();
  };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Griglia: Reveal allo scroll + Reset su TOP ---------- */
  let cardTriggers = [];
  const setupCardReveal = () => {
    cardTriggers.forEach((t) => t.kill());
    cardTriggers = [];
    if (!hasGSAP || reduce || !cards.length) return;
    gsap.killTweensOf(cards);
    gsap.set(cards, { autoAlpha: 0, y: 40, clipPath: 'inset(12% 0% 0% 0%)' });
    cardTriggers = ScrollTrigger.batch(cards, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        overwrite: 'auto',
      }),
    });
  };
  setupCardReveal();

  const resetRevealAfterTop = () => {
    setupCardReveal();
    if (hasGSAP) ScrollTrigger.refresh();
  };
  if (backTop) {
    backTop.addEventListener('click', () => {
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.2, onComplete: resetRevealAfterTop });
      } else {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        setTimeout(resetRevealAfterTop, reduce ? 0 : 700);
      }
    });
  }

  /* ---------- Menu overlay ---------- */
  const trigger = $('.menu-trigger');
  const setMenu = (open) => {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    menu.inert = !open;
    trigger.setAttribute('aria-expanded', String(open));
    trigger.firstElementChild.textContent = open ? 'CHIUDI' : 'MENU';
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) header.classList.add('is-solid'); else onScrollHeader();
    syncBackTop();
  };
  trigger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); trigger.focus(); } });

  $$('[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id || !id.startsWith('#')) return;
    const target = $(id);
    if (!target) return;
    e.preventDefault();
    const wasOpen = menu.classList.contains('is-open');
    if (wasOpen) setMenu(false);
    setTimeout(() => scrollToEl(target), wasOpen ? 380 : 0);
  }));

  /* ---------- Scheda caso fullscreen (FLIP stile Blue Planet) ---------- */
  const overlay = $('#case-overlay');
  const coBackdrop = $('#co-backdrop');
  const coStage = $('#co-media-stage');
  const coImg = $('#co-img');
  const coScrim = $('#co-scrim');
  const coClose = $('#co-close');
  const coCat = $('#co-cat');
  const coKicker = $('#co-kicker');
  const coTitle = $('#co-title');
  const coRule = $('#co-rule');
  const coLower = $('.co-lower', overlay);
  const coSubhead = $('#co-subhead');
  const coLead = $('#co-lead');
  const coCta = $('#co-cta');
  const coCounter = $('#co-counter');
  const coPrev = $('#co-prev');
  const coNext = $('#co-next');
  const coIdx = $('#co-idx');
  const coTotal = $('#co-total');

  const pad = (n) => String(n).padStart(2, '0');
  const catLabel = { brand: 'BRAND IDENTITY', packaging: 'PACKAGING', campagne: 'CAMPAGNE' };

  const populateCase = (card) => {
    const idx = Math.max(0, cards.indexOf(card));
    const cat = catLabel[card.dataset.cat] || '';
    const img = $('img', card);
    coImg.src = img.currentSrc || img.src;
    coImg.alt = img.alt;
    coImg.style.objectPosition = getComputedStyle(card).getPropertyValue('--pos') || 'center';
    coCat.textContent = cat;
    coTitle.textContent = card.dataset.title;
    coSubhead.textContent = cat ? `${cat} · METRICA` : 'METRICA';
    coLead.textContent = card.dataset.lead;
    coIdx.textContent = pad(idx + 1);
    coTotal.textContent = pad(cards.length);
  };

  const stepCase = (delta) => {
    if (isCaseAnimating || !isCaseOpen || !activeCard) return;
    const nextIdx = (cards.indexOf(activeCard) + delta + cards.length) % cards.length;
    activeCard = cards[nextIdx];
    populateCase(activeCard);
    if (hasGSAP && !reduce) {
      gsap.fromTo(
        [coImg, coTitle, coLower, coCat],
        { autoAlpha: 0.2 },
        { autoAlpha: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }
      );
    }
  };

  const openCase = (card) => {
    if (isCaseAnimating || isCaseOpen) return;
    activeCard = card;
    hideReticle();
    populateCase(card);

    if (lenis) lenis.stop();
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    overlay.inert = false;
    syncBackTop();

    if (!hasGSAP || reduce) {
      isCaseOpen = true;
      coBackdrop.style.opacity = '1';
      coScrim.style.opacity = '1';
      coClose.focus();
      return;
    }

    isCaseAnimating = true;
    const rect = card.getBoundingClientRect();

    gsap.set(coBackdrop, { autoAlpha: 0 });
    gsap.set(coStage, { top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    gsap.set(coScrim, { autoAlpha: 0 });
    gsap.set([coKicker, coCat, coClose, coCounter], { autoAlpha: 0, y: 0 });
    gsap.set(coTitle, { autoAlpha: 0, y: 28 });
    gsap.set(coRule, { scaleX: 0 });
    gsap.set(coLower, { autoAlpha: 0, y: 20 });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(coStage, { width: '100vw', height: '100svh' });
        isCaseAnimating = false;
        isCaseOpen = true;
        coClose.focus();
      },
    });

    tl.to(coBackdrop, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0)
      .to(coStage, { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight, duration: 0.85, ease: 'power4.inOut' }, 0)
      .to(coScrim, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.25)
      .to([coKicker, coCat, coClose, coCounter], { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, 0.55)
      .to(coTitle, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out' }, 0.60)
      .to(coRule, { scaleX: 1, duration: 0.7, ease: 'power3.inOut' }, 0.72)
      .to(coLower, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.85);
  };

  const finishClose = (onDone) => {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    if (hasGSAP) {
      gsap.set([coBackdrop, coStage, coScrim, coKicker, coCat, coClose, coCounter, coTitle, coRule, coLower], { clearProps: 'all' });
    }
    isCaseAnimating = false;
    isCaseOpen = false;
    if (lenis && !menu.classList.contains('is-open')) lenis.start();
    syncBackTop();
    hideReticle();
    if (onDone) onDone();
    else if (activeCard) activeCard.focus?.();
  };

  const closeCase = (onDone) => {
    if (isCaseAnimating || !isCaseOpen) return;
    if (!hasGSAP || reduce || !activeCard) {
      finishClose(onDone);
      return;
    }

    isCaseAnimating = true;
    gsap.set(activeCard, { autoAlpha: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' });
    const r0 = activeCard.getBoundingClientRect();
    if (r0.bottom < 0 || r0.top > window.innerHeight) {
      activeCard.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    const rect = activeCard.getBoundingClientRect();
    gsap.set(coStage, { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight });

    const tl = gsap.timeline({ onComplete: () => finishClose(onDone) });
    tl.to([coKicker, coCat, coClose, coCounter, coTitle, coLower], { autoAlpha: 0, y: -12, duration: 0.35, ease: 'power2.in' }, 0)
      .to(coRule, { scaleX: 0, duration: 0.35, ease: 'power2.in' }, 0.05)
      .to(coScrim, { autoAlpha: 0, duration: 0.35, ease: 'power2.in' }, 0.25)
      .to(coStage, { top: rect.top, left: rect.left, width: rect.width, height: rect.height, duration: 0.75, ease: 'power4.inOut' }, 0.32)
      .to(coBackdrop, { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 0.55);
  };

  coClose.addEventListener('click', () => closeCase());
  coPrev.addEventListener('click', () => stepCase(-1));
  coNext.addEventListener('click', () => stepCase(1));
  window.addEventListener('keydown', (e) => {
    if (!isCaseOpen) return;
    if (e.key === 'Escape') closeCase();
    else if (e.key === 'ArrowLeft') stepCase(-1);
    else if (e.key === 'ArrowRight') stepCase(1);
  });
  coCta.addEventListener('click', (e) => {
    e.preventDefault();
    closeCase(() => scrollToEl($('#contatti')));
  });
  cards.forEach((c) => {
    $('.film-tag', c).addEventListener('click', () => openCase(c));
    c.addEventListener('click', (e) => { if (!e.target.closest('.film-tag')) openCase(c); });
  });

  /* ---------- Hero M2: Expanding Frame ---------- */
  if (hasGSAP && !reduce) {
    const media = $('.hero-media');
    const heroImg = $('.hero-media img');
    const parts = ['.site-header .wordmark', '.menu-trigger', '.eyebrow', '.hero-title', '.hero-statement', '.scroll-circle', '.hero-socials'];
    gsap.set(media, { clipPath: 'inset(16% 24% 16% 24%)' });
    gsap.set(heroImg, { scale: 1.2 });
    gsap.set(parts, { autoAlpha: 0, y: 22 });
    const tl = gsap.timeline({ defaults: { ease: 'power4.inOut' } });
    tl.to(media, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5 }, 0.1)
      .to(heroImg, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0.1)
      .to(parts, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.95);
  }

  /* ---------- M10 Magnetic Reticle ---------- */
  if (hasGSAP && finePointer && !reduce) {
    const reticle = $('#reticle');
    const xTo = gsap.quickTo(reticle, 'x', { duration: 0.35, ease: 'power3.out' });
    const yTo = gsap.quickTo(reticle, 'y', { duration: 0.35, ease: 'power3.out' });
    let overCard = false;
    const show = () => { if (isCaseOpen || isCaseAnimating) return; overCard = true; gsap.to(reticle, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power3.out', overwrite: 'auto' }); };
    hideReticle = () => { overCard = false; gsap.to(reticle, { autoAlpha: 0, scale: 0.4, duration: 0.2, overwrite: 'auto' }); };
    window.addEventListener('mousemove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    cards.forEach((c) => {
      c.addEventListener('mouseenter', show);
      c.addEventListener('mouseleave', hideReticle);
    });
    window.addEventListener('scroll', () => { if (!overCard) hideReticle(); }, { passive: true });
  }

  /* ---------- Bio & Metodo: Text Reveal allo scroll ---------- */
  const splitWords = (el) => {
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        if (!parts.some((p) => p.trim())) return;
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const span = document.createElement('span');
            span.className = 'reveal-word';
            span.textContent = part;
            frag.appendChild(span);
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        [...node.childNodes].forEach(walk);
      }
    };
    walk(el);
  };

  const bio = $('#bio');
  if (bio && hasGSAP && !reduce) {
    $$('[data-reveal]', bio).forEach(splitWords);
    const words = $$('.reveal-word', bio);
    const listItems = $$('.bio-list li', bio);
    const pillars = $$('.bio-pillar', bio);

    if (words.length) {
      gsap.set(words, { opacity: 0.14 });
      gsap.to(words, {
        opacity: 1,
        stagger: 0.03,
        ease: 'none',
        scrollTrigger: {
          trigger: bio,
          start: 'top 82%',
          end: 'center 42%',
          scrub: 1.2,
        },
      });
    }
    if (listItems.length) {
      gsap.set(listItems, { opacity: 0.15, y: 12 });
      gsap.to(listItems, {
        opacity: 1,
        y: 0,
        stagger: 0.05,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.bio-body',
          start: 'top 84%',
          end: 'bottom 60%',
          scrub: 1.2,
        },
      });
    }
    if (pillars.length) {
      gsap.set(pillars, { opacity: 0.15, y: 18 });
      gsap.to(pillars, {
        opacity: 1,
        y: 0,
        stagger: 0.12,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.bio-pillars',
          start: 'top 88%',
          end: 'bottom 70%',
          scrub: 1.1,
        },
      });
    }
  }

  /* ---------- Avvio ---------- */
  const refresh = () => { if (hasGSAP) ScrollTrigger.refresh(); };
  if (document.readyState === 'complete') refresh(); else window.addEventListener('load', refresh);
  document.fonts && document.fonts.ready.then(refresh);
})();
