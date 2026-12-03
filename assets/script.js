(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = false; // animazioni sempre attive
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Split text into animated words ---------- */
  $$('.split').forEach(el => {
    let i = 0;
    const wrap = node => {
      const w = document.createElement('span'); w.className = 'w';
      const inner = document.createElement('span'); inner.style.setProperty('--i', i++);
      inner.appendChild(node); w.appendChild(inner); return w;
    };
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
          else frag.appendChild(wrap(document.createTextNode(part)));
        });
        el.replaceChild(frag, n);
      } else {
        const clone = n.cloneNode(true);
        el.replaceChild(wrap(clone), n);
      }
    });
  });

  /* ---------- Reveal observers ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: .05 });
  $$('.reveal, .split').forEach(el => io.observe(el));
  $$('.card').forEach((c, i) => { c.style.transitionDelay = `${(i % 3) * 90}ms`; io.observe(c); });

  /* ---------- Header, progress, floating CTA ---------- */
  const topbar = $('.topbar'), progress = $('.progress'), cta = $('.float-cta');
  const hero = $('.hero'), contact = $('#contatti');
  let lastY = scrollY, contactVisible = false;
  new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; onScroll(); }, { threshold: .15 }).observe(contact);
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    topbar.classList.toggle('scrolled', y > 30);
    topbar.classList.toggle('hide', y > lastY && y > 400 && !nav.classList.contains('open'));
    cta.classList.toggle('show', y > hero.offsetHeight * .8 && !contactVisible);
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const nav = $('.nav'), menuBtn = $('.menu-btn');
  menuBtn.addEventListener('click', () => menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')));
  $$('.nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); }));
  onScroll();

  /* ---------- Active section in nav ---------- */
  const links = new Map($$('.nav a').map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { links.forEach(a => a.classList.remove('active')); links.get(e.target.id)?.classList.add('active'); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- Layered words: open + mouse parallax ---------- */
  $$('.stack').forEach(stack => {
    if (reduced) return;
    stack.classList.add('collapsed');
    const so = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setTimeout(() => { stack.classList.remove('collapsed'); setTimeout(() => stack.classList.add('live'), 1200); }, 250);
      so.disconnect();
    }, { threshold: .3 });
    so.observe(stack);
  });
  {
    /* mouse parallax + idle "breathing" when the mouse is still (also on touch) */
    let tx = 0, ty = 0, cx = 0, cy = 0, last = -1e9;
    addEventListener('mousemove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; last = performance.now(); });
    const stacks = $$('.stack');
    let idle = 0;
    (function loop(t) {
      t = t || 0;
      idle = lerp(idle, t - last > 1600 ? 1 : 0, .02);
      const ix = Math.sin(t / 1400) * .7, iy = Math.cos(t / 1900) * .5;
      cx = lerp(cx, tx * (1 - idle) + ix * idle, .06); cy = lerp(cy, ty * (1 - idle) + iy * idle, .06);
      stacks.forEach(s => { s.style.setProperty('--mx', cx.toFixed(3)); s.style.setProperty('--my', cy.toFixed(3)); });
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Rotating words in hero ---------- */
  const words = ['grafica', 'video', 'campagne', 'AI generativa', 'social media', 'allestimenti', 'illustrazione'];
  const rot = $('.rot-word');
  if (rot && !reduced) {
    let wi = 0;
    setInterval(() => {
      rot.classList.add('out');
      setTimeout(() => {
        wi = (wi + 1) % words.length;
        rot.textContent = words[wi];
        rot.classList.remove('out'); rot.classList.add('in');
        void rot.offsetWidth; rot.classList.remove('in');
      }, 450);
    }, 2200);
  }

  /* ---------- Marquee reacting to scroll speed ---------- */
  const track = $('.marquee-track');
  if (track && !reduced) {
    let x = 0, boost = 0, prevY = scrollY;
    (function loop() {
      const dy = scrollY - prevY; prevY = scrollY;
      boost = lerp(boost, Math.min(Math.abs(dy) * .25, 14), .1);
      x -= .6 + boost;
      const half = track.scrollWidth / 2;
      if (-x >= half) x += half;
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Custom cursor ---------- */
  const cursor = $('.cursor'), cLabel = $('span', cursor);
  if (finePointer && !reduced) {
    let mx = -100, my = -100, x = -100, y = -100;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; cursor.classList.add('on'); });
    document.addEventListener('mouseleave', () => cursor.classList.remove('on'));
    (function loop() {
      x = lerp(x, mx, .2); y = lerp(y, my, .2);
      cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', e => {
      const work = e.target.closest('.work, .player');
      const link = e.target.closest('a, button, .filters button');
      cursor.classList.remove('big', 'link');
      if (work && !e.target.closest('.player.playing')) {
        cursor.classList.add('big');
        cLabel.textContent = work.classList.contains('player') ? 'Play' : (work.dataset.label || 'Apri');
      } else if (link) cursor.classList.add('link');
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * .25}px, ${dy * .35}px)`;
      });
      b.addEventListener('mouseleave', () => {
        b.style.transition = 'transform .5s cubic-bezier(.34,1.56,.64,1)';
        b.style.transform = '';
        setTimeout(() => b.style.transition = '', 500);
      });
    });
  }

  /* ---------- Tilt on AI cards ---------- */
  if (finePointer && !reduced) {
    $$('.ai-card').forEach(c => {
      c.addEventListener('mousemove', e => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `perspective(700px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-4px)`;
      });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; });
    });
  }

  /* ---------- AI flow: steps light up in sequence ---------- */
  const flow = $$('.ai-flow li');
  if (flow.length && !reduced) {
    let fi = 0, timer = null;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) {
        timer = setInterval(() => { flow.forEach((li, k) => li.classList.toggle('lit', k <= fi)); fi = (fi + 1) % (flow.length + 2); }, 650);
      } else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    }).observe($('.ai-flow'));
  }

  /* ---------- Counters ---------- */
  const fmt = n => n.toLocaleString('it-IT');
  const co = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    co.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, pre = el.dataset.prefix || '';
    if (reduced) return;
    const t0 = performance.now(), dur = 1600;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = pre + fmt(v);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => co.observe(el));

  /* ---------- Filters ---------- */
  const cards = $$('.cards .card');
  $$('.filters button').forEach(btn => btn.addEventListener('click', () => {
    $$('.filters button').forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', b === btn); });
    const f = btn.dataset.filter;
    let d = 0;
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.cat === f;
      c.hidden = !show;
      c.classList.remove('pop');
      if (show) { c.classList.add('in'); void c.offsetWidth; c.style.setProperty('--d', d++); c.style.transitionDelay = '0ms'; c.classList.add('pop'); }
    });
  }));

  /* ---------- Strips: arrows + drag ---------- */
  $$('[data-strip]').forEach(navEl => {
    const strip = document.getElementById(navEl.dataset.strip);
    const step = () => (strip.querySelector('.work')?.offsetWidth || 300) + 16;
    $('.prev', navEl).addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('.next', navEl).addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }));
  });
  let dragMoved = false;
  $$('.strip').forEach(strip => {
    let down = false, sx = 0, sl = 0;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; dragMoved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { dragMoved = true; strip.classList.add('dragging'); }
      strip.scrollLeft = sl - dx;
    });
    addEventListener('pointerup', () => { if (!down) return; down = false; setTimeout(() => strip.classList.remove('dragging'), 0); });
  });

  /* ---------- Video: hover preview + click to play ---------- */
  const stopAll = except => $$('.player video').forEach(v => { if (v.closest('.player') !== except) v.pause(); });
  $$('.player').forEach(p => {
    let preview = null;
    if (finePointer) {
      p.addEventListener('mouseenter', () => {
        if (p.classList.contains('playing')) return;
        preview = document.createElement('video');
        Object.assign(preview, { src: p.dataset.src + '#t=6', muted: true, loop: true, playsInline: true, preload: 'auto' });
        preview.style.zIndex = 0;
        p.prepend(preview);
        preview.play().then(() => p.classList.add('previewing')).catch(() => {});
      });
      p.addEventListener('mouseleave', () => {
        if (p.classList.contains('playing') || !preview) return;
        preview.pause(); preview.remove(); preview = null; p.classList.remove('previewing');
      });
    }
    const start = () => {
      if (p.classList.contains('playing')) return;
      stopAll(p);
      let v = preview;
      if (!v) { v = document.createElement('video'); v.src = p.dataset.src; v.playsInline = true; p.prepend(v); }
      v.loop = false; v.muted = false; v.controls = true; v.currentTime = 0;
      p.classList.remove('previewing'); p.classList.add('playing');
      v.play().catch(() => {});
      v.addEventListener('play', () => stopAll(p));
      preview = null;
    };
    p.addEventListener('click', start);
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } });
  });

  /* ---------- Lightbox ---------- */
  const lb = $('.lightbox'), lbImg = $('.lb-stage img', lb), lbCap = $('.lb-cap', lb), lbCount = $('.lb-count', lb);
  let group = [], idx = 0, lastFocus = null;
  const show = (i, animate = true) => {
    idx = (i + group.length) % group.length;
    const fig = group[idx], img = $('img', fig);
    const apply = () => {
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
      lbCap.textContent = $('figcaption', fig)?.textContent || img.alt || '';
      lbCount.textContent = group.length > 1 ? `${idx + 1} / ${group.length}` : '';
      lbImg.classList.remove('swap');
    };
    if (animate && !reduced) { lbImg.classList.add('swap'); setTimeout(apply, 180); } else apply();
  };
  const open = fig => {
    group = $$(`.work[data-group="${fig.dataset.group}"]`);
    lastFocus = document.activeElement;
    show(group.indexOf(fig), false);
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  };
  const close = () => {
    lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; lastFocus?.focus();
  };
  $$('.work').forEach(fig => {
    if (fig.hidden) return;
    fig.tabIndex = 0; fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', 'Apri: ' + ($('figcaption', fig)?.textContent || $('img', fig).alt));
    fig.addEventListener('click', () => { if (!dragMoved) open(fig); });
    fig.addEventListener('keydown', e => { if (e.key === 'Enter') open(fig); });
  });
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
  $('.lb-next', lb).addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let tsx = null;
  lb.addEventListener('touchstart', e => { tsx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (tsx === null) return;
    const dx = e.changedTouches[0].clientX - tsx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    tsx = null;
  });

  /* ---------- Copy email ---------- */
  const toast = $('.toast');
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast.textContent = 'Email copiata ✓'; }
    catch { toast.textContent = b.dataset.copy; }
    toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
  }));


  /* ---------- Retro poster: rainbow track + sunburst in the hero ---------- */
  const heroEl = $('.hero');
  if (heroEl) {
    const cols = ['var(--r-red)', 'var(--orange)', 'var(--sun)', 'var(--mint)', 'var(--r-teal)'];
    const paths = cols.map((c, i) => {
      const r1 = 200 - i * 26, r2 = 320 - r1, cx = 1260, cy = 350, vy = 580, cx2 = 940;
      return `<path pathLength="1" d="M1520 ${cy - r1} H${cx} A${r1} ${r1} 0 0 0 ${cx - r1} ${cy} V${vy} A${r2} ${r2} 0 0 1 ${cx2} ${vy + r2} H-60" stroke="${c}" style="--i:${i}"/>`;
    }).join('');
    heroEl.insertAdjacentHTML('afterbegin',
      `<div class="rays" aria-hidden="true"></div>` +
      `<svg class="track" viewBox="0 0 1440 1000" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${paths}</svg>`);
    requestAnimationFrame(() => setTimeout(() => heroEl.classList.add('drawn'), 300));
  }

  /* velocity skew on galleries */
  let pY = scrollY, skew = 0;
  (function loop80() {
    const dy = scrollY - pY; pY = scrollY;
    skew = lerp(skew, Math.max(-3, Math.min(3, dy * .12)), .12);
    document.documentElement.style.setProperty('--skew', skew.toFixed(2) + 'deg');
    requestAnimationFrame(loop80);
  })();

  /* ---------- Section titles drift with scroll ---------- */
  const titles = $$('.sec-title');
  (function drift() {
    const vh = innerHeight;
    titles.forEach(t => {
      const r = t.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2) / vh - .5;
      t.style.transform = `translateX(${(p * -70).toFixed(1)}px)`;
    });
    requestAnimationFrame(drift);
  })();

  /* ---------- Progetti personali: carousel di schermate ---------- */
  $$('[data-carousel]').forEach(c => {
    const slides = $$('.pp-slide', c), dots = $('.pp-dots', c), cap = $('.pp-cap', c), line = $('.scumm-line', c);
    const verbs = $$('.scumm-verbs li', c), stage = $('.pp-screens', c);
    const isGame = c.classList.contains('crt');
    let i = 0, timer = null, typing = null, userTook = false, visible = false, hover = false;
    dots.innerHTML = slides.map((_, k) => `<button type="button" aria-label="Vai alla schermata ${k + 1}"></button>`).join('');
    const db = $$('button', dots);
    const type = txt => {
      clearInterval(typing); line.textContent = ''; let n = 0;
      const verb = txt.split(' ')[0];
      verbs.forEach(v => v.classList.toggle('hot', v.textContent === verb));
      typing = setInterval(() => { line.textContent = txt.slice(0, ++n); if (n >= txt.length) clearInterval(typing); }, 38);
    };
    const go = n => {
      const prev = i;
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => {
        s.classList.toggle('is-active', k === i);
        s.classList.toggle('is-prev', k === prev && k !== i);
        s.tabIndex = k === i ? 0 : -1;
      });
      db.forEach((d, k) => d.classList.toggle('on', k === i));
      cap.textContent = $('figcaption', slides[i])?.textContent || '';
      if (line) type(slides[i].dataset.verb || '');
    };
    const user = n => { userTook = true; stop(); go(n); };
    $('.pp-prev', c).addEventListener('click', () => user(i - 1));
    $('.pp-next', c).addEventListener('click', () => user(i + 1));
    db.forEach((d, k) => d.addEventListener('click', () => user(k)));
    c.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); user(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); user(i + 1); }
    });
    // swipe
    let sx = null, swiped = false;
    stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
    stage.addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) { swiped = true; user(i + (dx < 0 ? 1 : -1)); }
      sx = null;
    });
    stage.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
    // autoplay while visible, until the user takes control
    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => { if (userTook || timer || !visible || hover) return; timer = setInterval(() => go(i + 1), isGame ? 4200 : 3400); };
    c.addEventListener('mouseenter', () => { hover = true; stop(); });
    c.addEventListener('mouseleave', () => { hover = false; play(); });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? play() : stop(); }, { threshold: .4 }).observe(c);
    go(0);
  });

  $('#year').textContent = new Date().getFullYear();
})();
