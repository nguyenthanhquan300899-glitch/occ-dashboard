(function () {
  const ease = 'cubic-bezier(.22,.8,.24,1)';
  function countUp(el, delay) {
    const raw = el.textContent.trim();
    const m = raw.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m) return;
    const numStr = m[2], hasDot = /\.\d{3}(\D|$)/.test(numStr) || /^\d{1,3}(\.\d{3})+$/.test(numStr);
    const decSep = numStr.includes(',') && !hasDot ? ',' : (hasDot ? null : '.');
    let target, dec = 0;
    if (hasDot) target = parseFloat(numStr.replace(/\./g, ''));
    else { const n = numStr.replace(',', '.'); target = parseFloat(n); dec = (n.split('.')[1] || '').length; }
    if (!isFinite(target)) return;
    const fmt = v => {
      if (hasDot) return Math.round(v).toLocaleString('de-DE');
      let s = v.toFixed(dec); if (decSep === ',') s = s.replace('.', ','); return s;
    };
    const t0 = performance.now() + delay, dur = 1100;
    el.textContent = m[1] + fmt(0) + m[3];
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = m[1] + fmt(target * (1 - Math.pow(1 - k, 3))) + m[3]; if (k < 1) requestAnimationFrame(step); else el.textContent = raw; };
    requestAnimationFrame(step);
    setTimeout(() => { el.textContent = raw; }, delay + dur + 400);
  }
  function animateIn(card, base) {
    let vi = 0, hi = 0;
    card.querySelectorAll('[data-occ="v"]').forEach(b => { b.style.transformOrigin = b.dataset.origin || 'bottom'; b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 800, delay: base + 120 + (vi++ % 24) * 30, easing: ease, fill: 'backwards' }); });
    card.querySelectorAll('[data-occ="h"]').forEach(b => { b.style.transformOrigin = 'left'; b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: base + 120 + (hi++ % 16) * 45, easing: ease, fill: 'backwards' }); });
    card.querySelectorAll('[data-occ="hl"]').forEach(b => { b.style.transformOrigin = 'left'; b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: base + 120 + (hi++ % 16) * 45, easing: ease, fill: 'backwards' }); });
    card.querySelectorAll('[data-occ="lbl"]').forEach(l => l.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: base + 650, easing: ease, fill: 'backwards' }));
    card.querySelectorAll('[data-occ="line"]').forEach(s => s.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 1500, delay: base + 150, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'backwards' }));
    card.querySelectorAll('[data-occ="dot"]').forEach((d, i) => d.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350, delay: base + 250 + i * 60, easing: ease, fill: 'backwards' }));
    card.querySelectorAll('[data-occ="donut"]').forEach(d => d.animate([{ strokeDashoffset: d.getAttribute('data-len') }, { strokeDashoffset: d.getAttribute('data-off') || 0 }], { duration: 1400, delay: base + 150, easing: ease, fill: 'backwards' }));
    card.querySelectorAll('[data-occ="map"]').forEach(m => m.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: base, easing: ease, fill: 'backwards' }));
    card.querySelectorAll('[data-occ="n"]').forEach((n, i) => countUp(n, base + 150 + i * 40));
  }
  function colorOf(el) {
    if (el.tagName === 'circle') return el.getAttribute('stroke');
    const cs = getComputedStyle(el); const m = (cs.backgroundImage.match(/rgba?\([^)]*\)/) || [])[0];
    return m || cs.backgroundColor;
  }
  function parseTip(t) {
    const i = t.indexOf(' · '), j = t.indexOf(': ');
    if (i > -1 && (j < 0 || i < j)) { const g = t.slice(0, i), rest = t.slice(i + 3), k = rest.indexOf(': '); return k > -1 ? { g, s: rest.slice(0, k), v: rest.slice(k + 2) } : { g, s: '', v: rest }; }
    if (j > -1) return { g: t.slice(0, j), s: '', v: t.slice(j + 2) };
    return { g: t, s: '', v: '' };
  }
  function initHover(stage) {
    const sc = () => stage.getBoundingClientRect().width / 1920 || 1;
    const tip = document.createElement('div');
    Object.assign(tip.style, { position: 'fixed', zIndex: 60, pointerEvents: 'none', padding: '8px 12px', borderRadius: '6px', background: '#fff', boxShadow: 'inset 0 0 0 1px rgb(228,231,236), 0 12px 24px -6px rgba(16,24,40,0.14), 0 4px 8px -2px rgba(16,24,40,0.06)', font: '500 12px/16px Inter, sans-serif', color: 'rgb(0,11,23)', whiteSpace: 'nowrap', opacity: '0', transition: 'opacity .12s ease', display: 'flex', flexDirection: 'column', gap: '6px' });
    document.body.appendChild(tip);
    const charts = [];
    stage.querySelectorAll('[data-occ="card"]').forEach(card => {
      const els = [...card.querySelectorAll('[data-tip]')].filter(e => e.getAttribute('data-tip'));
      if (!els.length) return;
      const vert = els.some(e => e.dataset.occ === 'v' || e.dataset.occ === 'dot');
      const host = vert ? (els[0].tagName === 'circle' ? els[0].closest('svg').parentElement : els[0].parentElement) : els[0].closest('[data-occ="card"]');
      const groups = new Map();
      els.forEach(e => { const p = parseTip(e.getAttribute('data-tip')); const key = vert ? p.g : p.g + '|' + Math.round(e.getBoundingClientRect().top / 4); if (!groups.has(key)) groups.set(key, { label: p.g, items: [] }); groups.get(key).items.push({ e, ...p }); });
      const band = document.createElement('div');
      Object.assign(band.style, { position: 'absolute', pointerEvents: 'none', background: 'rgba(46,144,250,0.14)', borderRadius: '2px', opacity: '0', transition: 'opacity .12s ease, left .12s ease, top .12s ease, width .12s ease, height .12s ease', zIndex: 0 });
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.insertBefore(band, host.firstChild);
      charts.push({ card, vert, host, groups: [...groups.values()], band });
    });
    let active = null;
    const clear = () => { if (!active) return; active.g.items.forEach(it => { it.e.style.filter = ''; if (it.e.tagName === 'circle') it.e.setAttribute('r', '3'); }); active.c.band.style.opacity = '0'; active = null; tip.style.opacity = '0'; };
    const bbox = (items, c) => { const s = sc(), hr = c.host.getBoundingClientRect(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; items.forEach(it => { const r = it.e.getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }); return { x0: (x0 - hr.left) / s, y0: (y0 - hr.top) / s, x1: (x1 - hr.left) / s, y1: (y1 - hr.top) / s, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
    stage.addEventListener('mousemove', e => {
      const c = charts.find(c => { const r = c.card.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (!c) { clear(); return; }
      const hr = c.host.getBoundingClientRect();
      if (e.clientX < hr.left || e.clientX > hr.right || e.clientY < hr.top || e.clientY > hr.bottom) { clear(); return; }
      let best = null, bd = 1e9;
      c.groups.forEach(g => { const b = bbox(g.items, c); const d = c.vert ? Math.abs(e.clientX - b.cx) : Math.abs(e.clientY - b.cy); if (d < bd) { bd = d; best = { g, b }; } });
      const s = sc(); const lim = c.vert ? 70 : 24;
      if (!best || bd / s > lim) { clear(); return; }
      if (!active || active.g !== best.g) {
        clear(); active = { c, g: best.g };
        const b = best.b, B = c.band.style, hw = c.host.offsetWidth, hh = c.host.offsetHeight;
        if (c.vert) { const w = Math.max(44, b.x1 - b.x0 + 24); B.left = ((b.x0 + b.x1) / 2 - w / 2) + 'px'; B.width = w + 'px'; B.top = '0px'; B.height = (best.g.items[0].e.tagName === 'circle' ? hh - 24 : Math.max(b.y1, hh - 30)) + 'px'; }
        else { B.left = '0px'; B.width = hw + 'px'; B.top = (b.y0 - 5) + 'px'; B.height = (b.y1 - b.y0 + 10) + 'px'; }
        B.opacity = '1';
        best.g.items.forEach(it => { it.e.style.filter = 'brightness(1.08) saturate(1.1)'; if (it.e.tagName === 'circle') it.e.setAttribute('r', '5'); });
        const rows = best.g.items.map(it => '<div style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;flex-shrink:0;background:' + colorOf(it.e) + '"></span><span style="font-weight:500;color:rgb(24,34,48)">' + (it.s || best.g.label) + '</span><span style="flex:1;min-width:12px"></span><span style="width:4px;height:4px;border-radius:50%;background:rgb(0,11,23)"></span><span style="font-weight:700">' + it.v + '</span></div>').join('');
        tip.innerHTML = (best.g.items.some(it => it.s) ? '<div style="font-weight:700;font-size:12px;line-height:16px;color:rgb(0,11,23)">' + best.g.label + '</div>' : '') + rows;
        tip.style.opacity = '1';
      }
      const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 14;
      let y = e.clientY - h - 12; if (y < 8) y = e.clientY + 16;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
    stage.addEventListener('mouseleave', clear);
  }
  function initMap(stage) {
    const fr = stage.querySelector('[data-fleet-map]'); if (!fr) return;
    stage.querySelectorAll('[data-map-btn]').forEach(b => b.addEventListener('click', ev => { const m = b.getAttribute('data-map-btn'); if (m === 'reset') { ev.stopPropagation(); const card = b.closest('[data-occ="card"]') || fr.closest('[data-occ="card"]'); if (card) { openPopup(stage, card); return; } } try { fr.contentWindow.postMessage({ occMap: m }, '*'); } catch (e) {} }));
  }
  function initWx(stage) {
    stage.querySelectorAll('[data-wx-track]').forEach(tr => {
      const n = +tr.getAttribute('data-wx-track') || 0; if (!n) return;
      const a = tr.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-n * 32) + 'px)' }], { duration: n * 2200, iterations: Infinity, easing: 'linear' });
      a.__wx = 1;
      const vp = tr.parentElement; vp.addEventListener('mouseenter', () => a.pause()); vp.addEventListener('mouseleave', () => a.play());
    });
  }
  function openPopup(stage, card) {
    const sc = stage.getBoundingClientRect().width / 1920 || 1;
    const w = card.offsetWidth; let h = card.offsetHeight;
    const ov = document.createElement('div');
    Object.assign(ov.style, { position: 'fixed', inset: '0', zIndex: '80', background: 'rgba(0,11,23,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0', transition: 'opacity .2s ease' });
    const box = document.createElement('div');
    Object.assign(box.style, { position: 'relative', flexShrink: '0' });
    const cl = card.cloneNode(true);
    cl.removeAttribute('data-occ');
    Object.assign(cl.style, { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px', transformOrigin: '0 0', transition: 'none', opacity: '1', boxShadow: '0 24px 48px -12px rgba(16,24,40,0.35)', borderRadius: '8px', background: '#fff', margin: '0', zIndex: '' });
    cl.querySelectorAll('img[data-crop="expand"]').forEach(e => { e.style.opacity = '0'; e.style.pointerEvents = 'none'; });
    const more = cl.querySelectorAll('[data-more]');
    if (more.length) {
      more.forEach(m => { m.style.display = 'contents'; });
      const meas = document.createElement('div'); Object.assign(meas.style, { position: 'fixed', left: '-99999px', top: '0', width: w + 'px', visibility: 'hidden' });
      const probe = cl; probe.style.transform = 'none'; probe.style.height = 'auto'; probe.style.position = 'relative';
      let p = more[0].parentElement; while (p && p !== cl) { p.style.height = 'auto'; p.style.maxHeight = 'none'; p.style.flex = 'none'; p.style.overflow = 'visible'; p = p.parentElement; }
      meas.appendChild(probe); document.body.appendChild(meas); h = Math.max(h, probe.offsetHeight); meas.remove();
      Object.assign(cl.style, { position: 'absolute', height: h + 'px' });
    }
    const z = Math.min(2 * sc, (innerWidth * 0.94) / w, (innerHeight * 0.9) / h);
    Object.assign(box.style, { width: w * z + 'px', height: h * z + 'px' }); cl.style.transform = 'scale(' + z + ')';
    const x = document.createElement('div');
    x.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="rgb(0,11,23)" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"></path></svg>';
    Object.assign(x.style, { position: 'absolute', right: '-14px', top: '-14px', width: '36px', height: '36px', borderRadius: '50%', background: '#fff', boxShadow: '0 4px 12px rgba(16,24,40,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: '2' });
    cl.querySelectorAll('img[data-crop="map-zoom"]').forEach(e => { e.parentElement.style.display = 'none'; });
    const cfr = cl.querySelector('[data-fleet-map]');
    if (cfr) cl.querySelectorAll('[data-map-btn]').forEach(b => { const m = b.getAttribute('data-map-btn'); if (m === 'reset') { b.style.pointerEvents = 'none'; return; } b.addEventListener('click', () => { try { cfr.contentWindow.postMessage({ occMap: m }, '*'); } catch (e) {} }); });
    box.appendChild(cl); box.appendChild(x); ov.appendChild(box); document.body.appendChild(ov);
    requestAnimationFrame(() => { ov.style.opacity = '1'; });
    const locked = []; [document.documentElement, document.body].forEach(el => { locked.push([el, el.style.overflow]); el.style.overflow = 'hidden'; });
    let p = stage.parentElement; while (p && p !== document.body) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') { locked.push([p, p.style.overflow]); p.style.overflow = 'hidden'; } p = p.parentElement; }
    const stop = e => e.preventDefault();
    ov.addEventListener('wheel', stop, { passive: false }); ov.addEventListener('touchmove', stop, { passive: false });
    box.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.22,.8,.24,1)' });
    cl.querySelectorAll('[data-occ="v"]').forEach((el, i) => el.animate([{ transform: 'scaleY(0)', transformOrigin: 'bottom' }, { transform: 'scaleY(1)', transformOrigin: 'bottom' }], { duration: 600, delay: 120 + i * 12, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
    cl.querySelectorAll('[data-occ="h"]').forEach((el, i) => el.animate([{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }], { duration: 600, delay: 120 + i * 12, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
    const close = () => { ov.style.opacity = '0'; box.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.85)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => ov.remove(), 200); removeEventListener('keydown', esc); locked.forEach(([el, v]) => { el.style.overflow = v; }); };
    const esc = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', e => { if (e.target === ov) close(); }); x.addEventListener('click', close); addEventListener('keydown', esc);
  }
  function initCardHover(stage) {
    stage.querySelectorAll('[data-occ="card"]').forEach(card => {
      const ex = card.querySelectorAll('img[data-crop="expand"]'); if (!ex.length) return;
      ex.forEach(e => { e.style.opacity = '0'; e.style.transition = 'opacity .2s ease, transform .2s ease'; e.style.transform = 'scale(.85)'; e.style.cursor = 'pointer'; });
      card.style.transition = 'transform .25s cubic-bezier(.22,.8,.24,1), box-shadow .25s ease';
      const base = card.style.boxShadow;
      ex.forEach(e => e.addEventListener('click', ev => { ev.stopPropagation(); openPopup(stage, card); }));
      card.addEventListener('mouseenter', () => { ex.forEach(e => { e.style.opacity = '1'; e.style.transform = 'none'; }); });
      card.addEventListener('mouseleave', () => { ex.forEach(e => { e.style.opacity = '0'; e.style.transform = 'scale(.85)'; }); });
    });
  }
  window.OCCAnimate = function (stage) {
    try { initHover(stage); initMap(stage); initWx(stage); initCardHover(stage); } catch (e) { console.warn(e); }
    const head = stage.querySelector('[data-occ="head"]');
    if (head) head.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: ease });
    const cards = [...stage.querySelectorAll('[data-occ="card"]')];
    const vh = window.innerHeight, sr = stage.getBoundingClientRect();
    const reveal = c => { if (c.dataset.occShown) return; c.dataset.occShown = 1; c.style.opacity = ''; };
    const revealAll = () => { cards.forEach(reveal); document.getAnimations().forEach(a => { if (a.__wx) return; try { a.finish(); } catch (e) {} }); };
    window.addEventListener('beforeprint', revealAll);
    if (document.visibilityState === 'hidden' || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ents => {
      ents.forEach(en => {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        const c = en.target, r = c.getBoundingClientRect();
        const first = !c.dataset.late;
        const d = first ? Math.min(700, Math.max(0, (r.top - sr.top) * 0.35 + (r.left - sr.left) * 0.08)) : 0;
        reveal(c);
        c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: d, easing: ease, fill: 'backwards' });
        animateIn(c, d);
      });
    }, { threshold: 0.1 });
    cards.forEach(c => { if (c.getBoundingClientRect().top > vh) c.dataset.late = 1; c.style.opacity = '0'; io.observe(c); });
    setTimeout(() => cards.forEach(c => { if (!c.dataset.late && !c.dataset.occShown) reveal(c); }), 1500);
    setTimeout(() => cards.forEach(c => { if (!c.dataset.occShown && c.getBoundingClientRect().top < vh * 1.5) reveal(c); }), 2500);
    let st; window.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => cards.forEach(c => { if (!c.dataset.occShown && c.getBoundingClientRect().top < vh) reveal(c); }), 700); }, { passive: true, capture: true });
    setTimeout(() => { if (document.visibilityState === 'hidden') revealAll(); }, 2500);
  };
})();
