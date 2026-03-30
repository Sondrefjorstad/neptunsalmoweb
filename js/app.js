/* ═══════════════════════════════════════════════
   NEPTUN SALMO — js/app.js
   Canvas frame scrubbing + Lenis + GSAP
   ═══════════════════════════════════════════════ */

'use strict';

/* ── CONFIG ─────────────────────────────────── */
const FRAME_COUNT       = 241;
const FRAME_SPEED       = 1.5;   // frames complete at ~67% of scroll container height
const IMAGE_SCALE       = 1.05;  // slight overcrop to avoid black edges
const CANVAS_FADE_START = 0.65;  // canvas starts fading at 65% of scroll container
const CANVAS_FADE_END   = 0.80;  // canvas fully gone at 80%

/* ── ELEMENTS ───────────────────────────────── */
const loader      = document.getElementById('loader');
const loaderFill  = document.getElementById('loader-fill');
const loaderPct   = document.getElementById('loader-pct');
const canvas      = document.getElementById('canvas');
const ctx         = canvas.getContext('2d');
const canvasWrap  = document.getElementById('canvas-wrap');
const darkOverlay = document.getElementById('dark-overlay');
const marqueeWrap = document.getElementById('marquee-wrap');
const marqueeText = document.getElementById('marquee-text');
const scrollCont  = document.getElementById('scroll-container');
const siteHdr     = document.getElementById('site-header');

/* ── STATE ──────────────────────────────────── */
const frames       = new Array(FRAME_COUNT).fill(null);
let   framesLoaded = 0;
let   currentFrame = 0;
let   bgColor      = '#050d18';
let   rafPending   = false;

/* ═══════════════════════════════════════════════
   1. CANVAS SETUP & RENDERER
   ═══════════════════════════════════════════════ */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w   = Math.round(window.innerWidth / 2);
  const h   = Math.round(window.innerHeight);
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = '100%';
  canvas.style.height = '100%';
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}

function drawFrame(idx) {
  const img = frames[idx];
  if (!img) return;
  const cw = canvas.width  / (window.devicePixelRatio || 1);
  const ch = canvas.height / (window.devicePixelRatio || 1);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

function scheduleFrame(idx) {
  if (idx === currentFrame) return;
  currentFrame = idx;
  if (!rafPending) {
    rafPending = true;
    requestAnimationFrame(() => {
      drawFrame(currentFrame);
      rafPending = false;
    });
  }
}

window.addEventListener('resize', resizeCanvas);

/* ═══════════════════════════════════════════════
   2. FRAME PRELOADER
   ═══════════════════════════════════════════════ */
function loadFrame(i) {
  return new Promise(resolve => {
    const img = new Image();
    const num = String(i + 1).padStart(4, '0');
    img.src = `frames/frame_${num}.webp`;
    img.onload = () => { frames[i] = img; framesLoaded++; resolve(); };
    img.onerror = () => { framesLoaded++; resolve(); };
  });
}

async function preloadFrames() {
  const phase1 = Array.from({ length: 25 }, (_, i) => loadFrame(i));
  await Promise.all(phase1);

  resizeCanvas();
  drawFrame(0);
  loaderFill.style.width = '20%';
  loaderPct.textContent = '20%';

  const phase2 = Array.from({ length: FRAME_COUNT - 25 }, (_, i) => loadFrame(i + 25));
  phase2.forEach(p => p.then(() => {
    const pct = Math.round((framesLoaded / FRAME_COUNT) * 100);
    loaderFill.style.width = pct + '%';
    loaderPct.textContent  = pct + '%';
  }));

  await Promise.all(phase2);
  setTimeout(initSite, 200);
}

/* ═══════════════════════════════════════════════
   3. GSAP ANIMATION HELPERS
   ═══════════════════════════════════════════════ */
function buildTimeline(type, children) {
  gsap.set(children, { opacity: 0 });
  const tl = gsap.timeline({ paused: true });

  switch (type) {
    case 'fade-up':
      gsap.set(children, { y: 40 });
      tl.to(children, { y: 0, opacity: 1, stagger: 0.12, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-left':
      gsap.set(children, { x: -60 });
      tl.to(children, { x: 0, opacity: 1, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-right':
      gsap.set(children, { x: 60 });
      tl.to(children, { x: 0, opacity: 1, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'stagger-up':
      gsap.set(children, { y: 50 });
      tl.to(children, { y: 0, opacity: 1, stagger: 0.15, duration: 0.8, ease: 'power3.out' });
      break;
    case 'clip-reveal':
      gsap.set(children, { clipPath: 'inset(100% 0 0 0)' });
      tl.to(children, { clipPath: 'inset(0% 0 0 0)', opacity: 1, stagger: 0.15, duration: 1.1, ease: 'power4.inOut' });
      break;
    default:
      tl.to(children, { opacity: 1, stagger: 0.1, duration: 0.7 });
  }

  return tl;
}

/* ═══════════════════════════════════════════════
   4. SECTION SETUP — element-based triggers, once
   ═══════════════════════════════════════════════ */
function setupSections() {
  const sections = document.querySelectorAll('.scroll-section');

  sections.forEach((sec) => {
    const children = [...sec.querySelectorAll(
      '.section-label, .hero-heading .word, .hero-tagline, .since-wrap, .scroll-arrow, ' +
      '.section-heading, .section-body, .section-note, ' +
      '.facility, .cert-item, .cta-button, .stat'
    )];

    const tl = buildTimeline(sec.dataset.animation, children);
    sec._tl = tl;

    if (sec.id === 's-hero') {
      // Hero plays on load, no scroll trigger needed
      return;
    }

    ScrollTrigger.create({
      trigger: sec,
      start: 'top 75%',
      once: true,
      onEnter: () => tl.play(),
    });
  });
}

/* ═══════════════════════════════════════════════
   5. COUNTER ANIMATIONS — element-based, once
   ═══════════════════════════════════════════════ */
function setupCounters() {
  document.querySelectorAll('.stat-number').forEach(el => {
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0', 10);

    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter() {
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target, duration: 2.2, ease: 'power2.out',
          onUpdate() { el.textContent = obj.val.toFixed(decimals); }
        });
      },
    });
  });
}

/* ═══════════════════════════════════════════════
   6. DARK OVERLAY — tied to stats section element
   ═══════════════════════════════════════════════ */
function setupOverlay() {
  ScrollTrigger.create({
    trigger: '#s-stats',
    start: 'top 60%',
    end: 'bottom 20%',
    onEnter:     () => gsap.to(darkOverlay, { opacity: 1, duration: 0.5 }),
    onLeave:     () => gsap.to(darkOverlay, { opacity: 0, duration: 0.5 }),
    onEnterBack: () => gsap.to(darkOverlay, { opacity: 1, duration: 0.5 }),
    onLeaveBack: () => gsap.to(darkOverlay, { opacity: 0, duration: 0.5 }),
  });
}

/* ═══════════════════════════════════════════════
   7. MARQUEE — tied to stats section element
   ═══════════════════════════════════════════════ */
function setupMarquee() {
  // Show/hide marquee with stats section
  ScrollTrigger.create({
    trigger: '#s-stats',
    start: 'top 40%',
    end: 'bottom top',
    onEnter:     () => marqueeWrap.classList.add('visible'),
    onLeave:     () => marqueeWrap.classList.remove('visible'),
    onEnterBack: () => marqueeWrap.classList.add('visible'),
    onLeaveBack: () => marqueeWrap.classList.remove('visible'),
  });

  // Horizontal scroll animation
  gsap.to(marqueeText, {
    xPercent: -30,
    ease: 'none',
    scrollTrigger: {
      trigger: scrollCont,
      start: 'top top',
      end:   'bottom bottom',
      scrub: true,
    }
  });
}

/* ═══════════════════════════════════════════════
   8. FRAME SCRUBBING + CANVAS FADE
   ═══════════════════════════════════════════════ */
function setupFrameScrub() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate(self) {
      const p = self.progress;

      // Frame scrubbing — finishes at CANVAS_FADE_START
      const acc = Math.min(p * FRAME_SPEED, 1);
      const idx = Math.min(Math.floor(acc * FRAME_COUNT), FRAME_COUNT - 1);
      scheduleFrame(idx);

      // Canvas fade-out
      if (p < CANVAS_FADE_START) {
        canvasWrap.style.opacity = '1';
        document.body.classList.remove('canvas-fading', 'canvas-gone');
      } else {
        const t = Math.min(1, (p - CANVAS_FADE_START) / (CANVAS_FADE_END - CANVAS_FADE_START));
        canvasWrap.style.opacity = (1 - t).toFixed(3);
        document.body.classList.add('canvas-fading');
        if (t >= 1) document.body.classList.add('canvas-gone');
        else        document.body.classList.remove('canvas-gone');
      }
    }
  });
}

/* ═══════════════════════════════════════════════
   9. HEADER SCROLL EFFECT
   ═══════════════════════════════════════════════ */
function setupHeader() {
  ScrollTrigger.create({
    trigger: document.body,
    start: '80px top',
    onEnter:     () => siteHdr.classList.add('scrolled'),
    onLeaveBack: () => siteHdr.classList.remove('scrolled'),
  });
}

/* ═══════════════════════════════════════════════
   10. FULL-WIDTH SECTION REVEALS (below scroll)
   ═══════════════════════════════════════════════ */
function setupFullWidthSections() {
  const ctaEls = document.querySelectorAll('#cta-section .fl-label, #cta-section .fl-heading, .cta-body, #cta-section .cta-button');
  gsap.set(ctaEls, { opacity: 0, y: 30 });
  gsap.to(ctaEls, {
    opacity: 1, y: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '#cta-section', start: 'top 80%', toggleActions: 'play none none none' }
  });

  const teamHdr = document.querySelectorAll('.team-header .fl-label, .team-header .fl-heading');
  gsap.set(teamHdr, { opacity: 0, y: 30 });
  gsap.to(teamHdr, {
    opacity: 1, y: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '#team-section', start: 'top 85%', toggleActions: 'play none none none' }
  });

  const teamCards = document.querySelectorAll('.t-card');
  gsap.set(teamCards, { opacity: 0, y: 48 });
  gsap.to(teamCards, {
    opacity: 1, y: 0, stagger: 0.09, duration: 0.85, ease: 'power3.out',
    scrollTrigger: { trigger: '#team-section', start: 'top 80%', toggleActions: 'play none none none' }
  });

  const contactEls = document.querySelectorAll('.contact-left .fl-label, .contact-left .fl-heading, .contact-text, .ci');
  gsap.set(contactEls, { opacity: 0, y: 28 });
  gsap.to(contactEls, {
    opacity: 1, y: 0, stagger: 0.1, duration: 0.8, ease: 'power2.out',
    scrollTrigger: { trigger: '#contact-section', start: 'top 80%', toggleActions: 'play none none none' }
  });
}

/* ═══════════════════════════════════════════════
   11. LENIS SMOOTH SCROLL
   ═══════════════════════════════════════════════ */
function initLenis() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/* ═══════════════════════════════════════════════
   12. INIT
   ═══════════════════════════════════════════════ */
function initSite() {
  loader.classList.add('out');
  setTimeout(() => loader.remove(), 900);

  gsap.registerPlugin(ScrollTrigger);
  initLenis();

  setupSections();
  setupCounters();
  setupFrameScrub();
  setupOverlay();
  setupMarquee();
  setupHeader();
  setupFullWidthSections();

  // Hero entrance
  const heroSec = document.getElementById('s-hero');
  if (heroSec && heroSec._tl) {
    gsap.delayedCall(0.3, () => heroSec._tl.play());
  }

  setTimeout(() => ScrollTrigger.refresh(), 150);
}

/* ═══════════════════════════════════════════════
   START
   ═══════════════════════════════════════════════ */
preloadFrames();
