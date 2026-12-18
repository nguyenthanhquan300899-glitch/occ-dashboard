(function () {
  'use strict';
  var W = 1920;
  var fit = document.getElementById('fit');
  var stage = document.getElementById('stage');
  var root = document.documentElement;
  var EASE = 'cubic-bezier(.22,.8,.24,1)';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var nameOf = function (el) { return el.getAttribute('data-name') || ''; };

  /* ---------- Scale 1920 design to the window ---------- */
  function scale() { return stage.getBoundingClientRect().width / W || 1; }
  function resize() {
    var s = Math.min(1, fit.clientWidth / W) || 1;
    stage.style.transform = 'scale(' + s + ')';
    fit.style.height = stage.offsetHeight * s + 'px';
  }
  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);
  resize();

  /* ---------- Smooth eased scrolling ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function scrollToEl(el) {
    var s = scale(), y = window.scrollY + el.getBoundingClientRect().top - (40 * s + 12);
    if (lenis) lenis.scrollTo(y, { duration: 1.2, easing: easeInOut });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- Sidebar: pinned, scroll-spy, click to jump ---------- */
  var side = stage.querySelector('[data-name="Sidebar - Dashboard"]');
  var sideNav = side && side.querySelector('[data-name="Nav"]');
  var navItems = side ? $$('[data-name^="Nav item - "]', side) : [];
  if (side) $$('img', side).forEach(function (img) {
    var w = img.parentElement;
    while (w && w !== side && getComputedStyle(w).display === 'contents') w = w.parentElement;
    if (!w || w === side) return;
    w.classList.add('occ-ico');
    w.style.webkitMaskImage = w.style.maskImage = 'url("' + img.getAttribute('src') + '")';
    img.style.opacity = '0';
  });
  var navMap = navItems.map(function (it) {
    var n = nameOf(it).slice(11);
    it.classList.remove('bg-[var(--primary\\/primary-light\\/20,#0090b333)]', 'border-[var(--stroke\\/brand,#00fff6)]', 'border-r-2', 'border-solid');
    it.classList.add('occ-nav');
    it.setAttribute('role', 'link'); it.setAttribute('tabindex', '0'); it.setAttribute('aria-label', n);
    var tipEl = document.createElement('span'); tipEl.className = 'occ-nav-tip'; tipEl.textContent = n; it.appendChild(tipEl);
    var sec = stage.querySelector('[data-name="Section - ' + n + '"]');
    var go = function () { if (sec) scrollToEl(sec); };
    it.addEventListener('click', go);
    it.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    return { it: it, sec: sec };
  });
  function spy() {
    var cur = navMap[0];
    navMap.forEach(function (m) { if (m.sec && m.sec.getBoundingClientRect().top < innerHeight * 0.35) cur = m; });
    navMap.forEach(function (m) { m.it.classList.toggle('occ-nav-on', m === cur); });
  }
  /* Header and sidebar icons live in fixed layers (scaled like the stage), so they never lag while scrolling */
  function fixLayer(el, cls) {
    var ph = document.createElement('div');
    ph.style.cssText = 'width:' + el.offsetWidth + 'px;height:' + el.offsetHeight + 'px;flex-shrink:0';
    el.parentNode.insertBefore(ph, el);
    var layer = document.createElement('div'); layer.className = 'occ-fixed ' + cls;
    layer.style.width = el.offsetWidth + 'px';
    layer.appendChild(el); document.body.appendChild(layer);
    return { layer: layer, ph: ph };
  }
  var pinEl = stage.querySelector('[data-name="Header"]');
  var topL = pinEl ? fixLayer(pinEl, 'occ-top') : null;
  var navL = sideNav ? fixLayer(sideNav, 'occ-side') : null;
  function placeFixed() {
    var s = Math.min(1, fit.clientWidth / W) || 1;
    if (topL) topL.layer.style.transform = 'scale(' + s + ')';
    if (navL) { navL.layer.style.transform = 'translateY(' + (40 * s) + 'px) scale(' + s + ')'; }
  }
  function onScroll() {
    spy();
    if (pinEl) pinEl.classList.toggle('occ-pinned', window.scrollY > 2);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', placeFixed);
  placeFixed(); onScroll();

  /* ---------- Light / Dark switch ---------- */
  var toggle = document.querySelector('[data-name="Dark Light"]');
  function applyTheme(t, animate) {
    if (animate && !reduce) {
      root.classList.add('theme-anim');
      setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
    }
    root.setAttribute('data-theme', t);
    if (toggle && toggle.children.length >= 2) {
      var a = toggle.children[0], k = toggle.children[1];
      var icoA = a.firstElementChild, icoK = k.firstElementChild;
      var wantSunInKnob = t === 'light';
      var sunInKnob = icoK && /Sunny/.test(nameOf(icoK));
      if (icoA && icoK && wantSunInKnob !== sunInKnob) { a.appendChild(icoK); k.appendChild(icoA); }
    }
    try { localStorage.setItem('occ-theme', t); } catch (e) {}
  }
  if (toggle) {
    toggle.style.cursor = 'pointer';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('tabindex', '0');
    toggle.setAttribute('aria-label', 'Chuyển giao diện sáng / tối');
    var flip = function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      toggle.setAttribute('aria-checked', next === 'dark');
      if (reduce || !document.startViewTransition) { applyTheme(next, !reduce); return; }
      var r = toggle.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var vt = document.startViewTransition(function () { applyTheme(next, false); });
      vt.ready.then(function () {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
      });
    };
    toggle.addEventListener('click', flip);
    toggle.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  }
  var saved = null;
  try { saved = localStorage.getItem('occ-theme'); } catch (e) {}
  applyTheme(saved === 'light' ? 'light' : 'dark', false);

  $$('[data-name^="TOSS_Table Header"] p').forEach(function (p) { if (p.textContent.trim() === 'Phát sinh') { p.style.whiteSpace = 'nowrap'; } });
  $$('[data-name^="TOSS_Table cell"] p').forEach(function (p) { if (/^\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}$/.test(p.textContent.trim())) p.style.whiteSpace = 'nowrap'; });
  /* Tankering: status chips sit right of the title, total shown as plain text at the far right */
  $$('[data-name="Chart Header"]').forEach(function (ch) {
    var lab = ch.querySelector(':scope > [data-name="Labels"]'), head = ch.querySelector(':scope > [data-name="Header"]');
    if (!lab || !head) return;
    var tot = $$('[data-name="Status"]', lab).filter(function (s) { return /Tổng CB khuyến nghị/.test(s.textContent); })[0];
    if (!tot) return;
    var title = head.querySelector(':scope > p'), sp = head.querySelector(':scope > [data-name="Spacer"]');
    var tp = document.createElement('p');
    tp.className = (tot.querySelector('p') || {}).className || '';
    tp.style.color = 'var(--text\\/primary)'; tp.style.marginRight = '8px'; tp.style.whiteSpace = 'nowrap';
    tp.textContent = tot.textContent.trim();
    tot.remove();
    head.style.alignItems = 'center'; head.style.gap = '12px';
    if (title) title.after(lab);
    if (sp) sp.after(tp);
  });

  function isTableRow(r) {
    if (!r.querySelector('[data-name^="TOSS_Table cell"]')) return false;
    if (r.querySelector('[data-name="Chart Header"]')) return false;
    return !$$('[data-name^="Row"]', r).some(function (x) { return x.querySelector('[data-name^="TOSS_Table cell"]'); });
  }
  /* ---------- Chart cards ---------- */
  var cards = $$('[data-name="Chart Header"]').map(function (h) { return h.parentElement; });
  function header(card) { return $$('[data-name="Chart Header"]', card)[0]; }
  function cardTitle(card) { var p = header(card).querySelector('p'); return p ? p.textContent.trim() : ''; }
  function inHeader(card, el) { var h = header(card); return h && h.contains(el); }
  function rectIn(el) {
    var r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(), s = scale();
    return { x: (r.left - sr.left) / s, y: (r.top - sr.top) / s, w: r.width / s, h: r.height / s, r: r };
  }
  function firstColor(el) {
    var cs = getComputedStyle(el);
    var m = (cs.backgroundImage || '').match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/i);
    if (m) return m[0];
    if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') return cs.backgroundColor;
    return 'var(--text\\/brand)';
  }
  var NUM = /^[+\-]?\d[\d.,]*\s*%?$/;
  var SKIP = /^(Item|Row|Label|Target|Range|Block|Stat|Group|Panel|Select|Button|Chart|TOSS_Table|Icon|Series|Line|DataPoints|Point|Grid|Section|KPI|Heading|Header|Body|Legend|Swatch|Plot|Axis|Card|Column|Frame|Title|Value|Limit)\b/i;

  function legend(card) {
    return $$('[data-name^="Item - "]', card).map(function (it) {
      var sw = it.querySelector('div') || it;
      return { name: nameOf(it).slice(7), color: firstColor(sw) };
    });
  }

  /* Bars: layers named "Group - Series" or "Group - Series: value" */
  function barModel(card) {
    var marks = [];
    $$('[data-name*=" - "]', card).forEach(function (el) {
      if (inHeader(card, el)) return;
      var n = nameOf(el);
      if (SKIP.test(n)) return;
      var m = n.match(/^(.+?) - (.+?)(?::\s*(.+))?$/);
      if (!m) return;
      var r = rectIn(el);
      if (r.w < 2 || r.h < 2 || r.w > 1400) return;
      marks.push({ el: el, g: m[1], s: m[2], v: m[3] || null, rc: r });
    });
    if (marks.length < 2) return null;
    var vert = marks.filter(function (k) { return k.rc.h >= k.rc.w; }).length >= marks.length / 2;
    var labels = $$('p', card).filter(function (p) { return !inHeader(card, p) && NUM.test(p.textContent.trim()); }).map(function (p) { return { p: p, rc: rectIn(p) }; });
    marks.forEach(function (k) {
      if (k.v) return;
      var best = null, bd = 1e9;
      labels.forEach(function (l) {
        var cx = l.rc.x + l.rc.w / 2, cy = l.rc.y + l.rc.h / 2, d;
        if (vert) {
          if (cx < k.rc.x - 6 || cx > k.rc.x + k.rc.w + 6 || l.rc.y + l.rc.h > k.rc.y + 4) return;
          d = k.rc.y - (l.rc.y + l.rc.h);
        } else {
          if (cy < k.rc.y - 4 || cy > k.rc.y + k.rc.h + 4 || l.rc.x < k.rc.x + k.rc.w - 4) return;
          d = l.rc.x - (k.rc.x + k.rc.w);
        }
        if (d >= -4 && d < bd && d < 40) { bd = d; best = l; }
      });
      if (best) { k.v = best.p.textContent.trim(); best.p.__val = 1; k.lbl = best.p; }
    });
    var groups = {};
    var order = [];
    marks.forEach(function (k) {
      if (!groups[k.g]) { groups[k.g] = { name: k.g, items: [], seen: {} }; order.push(k.g); }
      var G = groups[k.g];
      if (G.seen[k.s + '|' + k.v]) { G.items.forEach(function (it) { if (it.s === k.s) it.els.push(k.el); }); return; }
      G.seen[k.s + '|' + k.v] = 1;
      G.items.push({ s: k.s, v: k.v, color: firstColor(k.el), els: [k.el] });
    });
    return { type: 'bar', vert: vert, groups: order.map(function (g) { return groups[g]; }), marks: marks };
  }

  function rgbOf(c) {
    var m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (m) return [+m[1], +m[2], +m[3]];
    m = String(c).match(/#([0-9a-f]{6})/i); if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    return null;
  }
  function dist(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }
  /* Read the series colour baked into each point icon (same-origin SVG) */
  var svgCache = {};
  function tintPoints() {
    $$('[data-name^="Series"] img,[data-name^="DataPoint"] img,[data-name^="Point"] img').forEach(function (img) {
      var src = img.getAttribute('src'); if (!/\.svg$/.test(src)) return;
      (svgCache[src] || (svgCache[src] = fetch(src).then(function (r) { return r.text(); }).catch(function () { return ''; }))).then(function (t) {
        var best = null, sat = -1;
        (t.match(/#[0-9a-fA-F]{6}\b|rgb\([^)]*\)/g) || []).forEach(function (c) {
          var v = rgbOf(c); if (!v) return; var s2 = Math.max.apply(null, v) - Math.min.apply(null, v);
          if (s2 > sat) { sat = s2; best = v; }
        });
        if (best && sat > 40) img.__rgb = best;
      });
    });
  }
  if (location.protocol !== 'file:') tintPoints();

  /* Theme-aware icons: single-colour SVGs whose colour is a dark-mode token are inlined and painted with that token */
  var ICON_MAP = { '#00fff6': 'var(--text\\/brand,#00fff6)', '#98a2b3': 'var(--text\\/tertiary,#98a2b3)', '#d0d5dd': 'var(--text\\/secondary,#d0d5dd)', '#e4e7ec': 'var(--button\\/neutral\\/fg,#e4e7ec)' };
  function iconVar(c, img) {
    var bdg = img.closest('[data-name^="Badge"],[data-name$="Status"],[data-name^="Chip"]');
    if (bdg) {
      var tp = bdg.querySelector('p'), m = tp && (tp.getAttribute('class') || '').match(/text-\[color:(var\([^\]]*\))\]/);
      if (m) return m[1].replace(/\\/g, '\\');
      if (bdg.matches('[data-name="Status"]')) return null;
    }
    if (ICON_MAP[c]) return ICON_MAP[c];
    if (c === '#ffffff' || c === 'white') {
      if (img.closest('[data-name^="Icon Button"]')) return 'var(--button\\/neutral\\/fg,#e4e7ec)';
      if (img.closest('[data-name="Header"]') && !img.closest('[data-name="Live clock"],[data-name="Dark Light"],[data-name^="Switch"]')) return 'var(--text\\/primary,#fff)';
    }
    return null;
  }
  function themeIcons() {
    $$('img').forEach(function (img) {
      var src = img.getAttribute('src') || '';
      if (!/\.svg$/.test(src) || img.closest('[data-name="Sidebar - Dashboard"],[data-name="Nav"],[data-name^="Series"],[data-name^="DataPoint"],[data-name^="Point"]')) return;
      (svgCache[src] || (svgCache[src] = fetch(src).then(function (r) { return r.text(); }).catch(function () { return ''; }))).then(function (t) {
        if (!t || /<image|linearGradient|radialGradient/.test(t)) return;
        var cols = {};
        (t.match(/(?:fill|stroke|stop-color)="([^"]+)"/g) || []).forEach(function (m) { var v = m.split('"')[1].toLowerCase(); if (v !== 'none') cols[v] = 1; });
        var keys = Object.keys(cols); if (keys.length !== 1) return;
        var v = iconVar(keys[0], img); if (!v || !img.isConnected) return;
        var re = new RegExp('(fill|stroke)="' + keys[0].replace('#', '\\#') + '"', 'gi');
        var doc = new DOMParser().parseFromString(t.replace(re, '$1="currentColor"'), 'image/svg+xml');
        var svg = doc.documentElement; if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
        svg = document.importNode(svg, true);
        svg.setAttribute('class', img.getAttribute('class') || '');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.color = v;
        img.replaceWith(svg);
      });
    });
  }
  if (location.protocol !== 'file:') themeIcons();

  /* Lines: small point layers + x/y axis labels */
  function lineModel(card) {
    var pts = $$('img', card).filter(function (el) {
      if (!el.closest('[data-name^="Series"],[data-name^="DataPoint"],[data-name^="Point"]')) return false;
      var r = rectIn(el); return r.w >= 3 && r.w <= 16 && r.h >= 3 && r.h <= 16;
    });
    pts = pts.filter(function (el) { return !pts.some(function (o) { return o !== el && el.contains(o); }); });
    if (pts.length < 4) return null;
    var ps = $$('p', card).filter(function (p) { return !inHeader(card, p); }).map(function (p) { return { t: p.textContent.trim(), rc: rectIn(p) }; });
    var xs = ps.filter(function (p) { return /^\d{2}h$|^\d{2}\/\d{2}$/.test(p.t); });
    var ys = ps.filter(function (p) { return /^\d[\d.,]*%?$/.test(p.t) && xs.indexOf(p) < 0; });
    if (xs.length < 2 || ys.length < 2) return null;
    var minX = Math.min.apply(null, xs.map(function (p) { return p.rc.x; }));
    ys = ys.filter(function (p) { return p.rc.x < minX + 10; });
    if (ys.length < 2) return null;
    ys.sort(function (a, b) { return a.rc.y - b.rc.y; });
    var y0 = ys[0], y1 = ys[ys.length - 1];
    var v0 = parseFloat(y0.t.replace(',', '.')), v1 = parseFloat(y1.t.replace(',', '.'));
    var c0 = y0.rc.y + y0.rc.h / 2, c1 = y1.rc.y + y1.rc.h / 2;
    var pct = /%$/.test(y0.t);
    var leg = legend(card);
    var series = [];
    var points = pts.map(function (el) {
      var r = rectIn(el), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      var host = el.closest('[data-name^="DataPoints"],[data-name^="Series"],[data-name^="Point "]');
      var key = host ? nameOf(host) : '';
      var sName = null;
      var m = key.match(/^DataPoints - (?:Series \d+ - )?(.+)$/);
      if (m) sName = m[1];
      else if (/^Point /.test(key)) {
        var sib = $$('img', host).filter(function (x) { return pts.indexOf(x) >= 0; });
        var i = sib.indexOf(el); sName = leg[i] ? leg[i].name : 'Series ' + (i + 1);
      } else {
        var dn = key.match(/(\d+)/);
        if (dn && leg[+dn[1] - 1]) sName = leg[+dn[1] - 1].name;
        else { if (series.indexOf(key) < 0) series.push(key); sName = key; }
      }
      if (!m && el.__rgb && leg.length) {
        var bi = -1, bd = 1e9;
        leg.forEach(function (l, i) { var c = rgbOf(l.color); if (!c) return; var d = dist(c, el.__rgb); if (d < bd) { bd = d; bi = i; } });
        if (bi >= 0 && bd < 160) sName = leg[bi].name;
      }
      var color = null;
      leg.forEach(function (l) { if (l.name === sName) color = l.color; });
      var val = v0 + (cy - c0) * (v1 - v0) / (c1 - c0);
      return { el: el, cx: cx, cy: cy, s: sName, color: color || 'var(--text\\/brand)', v: val };
    });
    if (series.length) {
      var taken = points.map(function (p) { return p.s; });
      var free = leg.map(function (l) { return l.name; }).filter(function (n) { return taken.indexOf(n) < 0; });
      points.forEach(function (p) { var i = series.indexOf(p.s); if (i >= 0) { p.s = free[i] || p.s; leg.forEach(function (l) { if (l.name === p.s) p.color = l.color; }); } });
    }
    var plotTop = Math.min.apply(null, ys.map(function (p) { return p.rc.y; }));
    var plotBot = Math.max.apply(null, ys.map(function (p) { return p.rc.y + p.rc.h; }));
    var cols = xs.map(function (x) { return { t: x.t, cx: x.rc.x + x.rc.w / 2 }; }).sort(function (a, b) { return a.cx - b.cx; });
    return { type: 'line', points: points, cols: cols, top: plotTop, bot: plotBot, pct: pct, dec: /[.,]/.test(y0.t + y1.t) ? 1 : 0 };
  }

  function rowModel(card) {
    var rows = $$('[data-name^="Row"]', card).filter(function (r) { return !inHeader(card, r); });
    var table = rows.filter(isTableRow);
    var named = rows.filter(function (r) { return /^Row - /.test(nameOf(r)) && !r.querySelector('[data-name^="TOSS_Table cell"]'); });
    return { table: table, named: named };
  }

  /* ---------- Overlay: highlight + guide + tooltip ---------- */
  var hl = document.createElement('div'); hl.className = 'occ-hl'; stage.appendChild(hl);
  var guide = document.createElement('div'); guide.className = 'occ-guide'; stage.appendChild(guide);
  var tip = document.createElement('div'); tip.className = 'occ-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showTip(title, rows, foot, ev) {
    tip.innerHTML = '<div class="occ-tip-title">' + esc(title) + '</div>' + rows.map(function (r) {
      return '<div class="occ-tip-row"><span class="occ-dot" style="background:' + r.color + '"></span><span class="occ-tip-l">' + esc(r.l) + '</span><span class="occ-tip-v">' + esc(r.v == null ? '' : r.v) + '</span></div>';
    }).join('') + (foot ? '<div class="occ-tip-foot">' + esc(foot) + '</div>' : '');
    tip.classList.add('on');
    moveTip(ev);
  }
  function moveTip(ev) {
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var x = ev.clientX + 16, y = ev.clientY - h - 14;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 16;
    if (y < 8) y = ev.clientY + 18;
    tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  function box(x, y, w, h) { hl.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px'; hl.classList.add('on'); }
  var activeRow = null;
  function hideAll() {
    tip.classList.remove('on'); hl.classList.remove('on'); guide.classList.remove('on');
    if (activeRow) { activeRow.classList.remove('occ-row-on'); activeRow = null; }
  }
  function fmt(v, dec, pct) { return (dec ? v.toFixed(dec) : String(Math.round(v))) + (pct ? '%' : ''); }

  cards.forEach(function (card) {
    var model = null;
    card.addEventListener('mouseenter', function () {
      var rows = rowModel(card);
      model = { bar: barModel(card), line: lineModel(card), rows: rows, title: cardTitle(card) };
    });
    card.addEventListener('mouseleave', function () { hideAll(); model = null; });
    card.addEventListener('mousemove', function (ev) {
      if (!model) return;
      var sr = stage.getBoundingClientRect(), s = scale();
      var px = (ev.clientX - sr.left) / s, py = (ev.clientY - sr.top) / s;
      var tr = ev.target.closest('[data-name^="Row"]');
      if (tr && model.rows.table.indexOf(tr) >= 0) {
        if (activeRow !== tr) { hideAll(); activeRow = tr; tr.classList.add('occ-row-on'); }
        return;
      }
      if (activeRow) { activeRow.classList.remove('occ-row-on'); activeRow = null; }
      if (!tr || model.rows.named.indexOf(tr) < 0) {
        tr = null;
        model.rows.named.forEach(function (r) { var q = rectIn(r); if (py >= q.y - 5 && py <= q.y + q.h + 5 && px >= q.x - 10 && px <= q.x + q.w + 10) tr = r; });
      }
      if (tr && model.rows.named.indexOf(tr) >= 0) {
        var rr = rectIn(tr);
        box(rr.x - 4, rr.y - 3, rr.w + 8, rr.h + 6);
        var vals = $$('p', tr).map(function (p) { return p.textContent.trim(); }).filter(Boolean);
        var label = nameOf(tr).slice(6);
        var colored = $$('div', tr).filter(function (d) { var c = getComputedStyle(d); return c.backgroundImage !== 'none'; })[0];
        var rowsOut = vals.filter(function (v) { return v !== label && v !== '|'; }).map(function (v, i) { return { l: i === 0 ? label : '', v: v, color: colored ? firstColor(colored) : 'var(--text\\/brand)' }; });
        var lv = $$('[data-name*=": "]', tr).map(nameOf).filter(function (n) { return n.indexOf(label + ':') === 0; })[0];
        if (lv) { showTip(model.title, [{ l: label, v: lv.slice(label.length + 1).trim(), color: colored ? firstColor(colored) : 'var(--text\\/brand)' }], null, ev); return; }
        showTip(label, rowsOut.length ? [{ l: label, v: rowsOut.map(function (r) { return r.v; }).join(' · '), color: rowsOut[0].color }] : [], null, ev);
        return;
      }
      var b = model.bar;
      if (b) {
        var hit = null;
        b.groups.forEach(function (G) {
          var u = G.items.reduce(function (a, it) { it.els.forEach(function (el) { var r = rectIn(el); a.x0 = Math.min(a.x0, r.x); a.y0 = Math.min(a.y0, r.y); a.x1 = Math.max(a.x1, r.x + r.w); a.y1 = Math.max(a.y1, r.y + r.h); }); return a; }, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
          G.u = u;
          if (b.vert ? (px >= u.x0 - 10 && px <= u.x1 + 10) : (py >= u.y0 - 6 && py <= u.y1 + 6)) hit = G;
        });
        if (hit) {
          var u = hit.u;
          if (b.vert) {
            var top = Math.min.apply(null, b.groups.map(function (G) { return G.u.y0; })) - 20;
            box(u.x0 - 8, Math.max(top, u.y0 - 24), u.x1 - u.x0 + 16, u.y1 - Math.max(top, u.y0 - 24) + 4);
          } else box(u.x0 - 6, u.y0 - 6, u.x1 - u.x0 + 12, u.y1 - u.y0 + 12);
          showTip(hit.name + ' · ' + model.title, hit.items.map(function (it) { return { l: it.s, v: it.v, color: it.color }; }), null, ev);
          return;
        }
      }
      var L = model.line;
      if (L && py >= L.top - 10 && py <= L.bot + 10) {
        var col = null, cd = 1e9;
        L.cols.forEach(function (c) { var d = Math.abs(c.cx - px); if (d < cd) { cd = d; col = c; } });
        var step = L.cols.length > 1 ? L.cols[1].cx - L.cols[0].cx : 40;
        if (col && cd < step * 0.6) {
          var near = L.points.filter(function (p) { return Math.abs(p.cx - col.cx) < step * 0.5; });
          var gx = near.length ? near[0].cx : col.cx;
          guide.style.cssText = 'left:' + gx + 'px;top:' + L.top + 'px;height:' + (L.bot - L.top) + 'px';
          guide.classList.add('on'); hl.classList.remove('on');
          var title = /^\d{2}h$/.test(col.t) ? col.t.slice(0, 2) + ':00 - ' + String((+col.t.slice(0, 2) + 1) % 24).padStart(2, '0') + ':00' : col.t;
          var seen = {};
          var out = near.filter(function (p) { if (seen[p.s]) return false; seen[p.s] = 1; return true; }).map(function (p) { return { l: p.s, v: fmt(p.v, L.dec, L.pct), color: p.color }; });
          if (out.length) { showTip(title, out, null, ev); return; }
        }
      }
      tip.classList.remove('on'); hl.classList.remove('on'); guide.classList.remove('on');
    });
  });

  /* ---------- Animations: on open and on data update ---------- */
  function countUp(el, from) {
    var raw = el.getAttribute('data-raw') || el.textContent.trim();
    el.setAttribute('data-raw', raw);
    var m = raw.match(/^([^\d]*)(\d[\d.,]*)(.*)$/);
    if (!m) return;
    var num = m[2], thou = /^\d{1,3}(\.\d{3})+$/.test(num) || /^\d{1,3}(,\d{3})+$/.test(num);
    var sep = thou ? (num.indexOf('.') > -1 ? '.' : ',') : null;
    var dsep = !thou && num.indexOf(',') > -1 ? ',' : '.';
    var target = thou ? parseFloat(num.split(sep).join('')) : parseFloat(num.replace(',', '.'));
    if (!isFinite(target) || target === 0) return;
    var dec = thou ? 0 : ((num.replace(',', '.').split('.')[1] || '').length);
    var f = function (v) {
      if (thou) { var s = String(Math.round(v)); return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
      var t = v.toFixed(dec); return dsep === ',' ? t.replace('.', ',') : t;
    };
    var start = from == null ? 0 : target * from;
    var t0 = performance.now(), dur = from == null ? 1100 : 700;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + f(start + (target - start) * e) + m[3];
      if (k < 1) requestAnimationFrame(step); else el.textContent = raw;
    })(t0);
  }
  function kpiNumbers(el) { return $$('p', el).filter(function (p) { return /text-\[(24|30)px\]/.test(p.className) && /\d/.test(p.textContent); }); }
  /* Gauges (semicircle): value arc drawn as a dashed path so it can wipe in and move with data */
  var gauges = $$('[data-name="Gauge"]').map(function (g) {
    var vEl = g.querySelector('[data-name^="Value: "]'), tr = g.querySelector('[data-name="Track"]');
    if (!vEl || !tr) return null;
    var m = nameOf(vEl).match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/); if (!m) return null;
    var v = +m[1], max = +m[2];
    var box = tr.firstElementChild || tr;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 129.714 64.8568'); svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    var gid = 'occG' + Math.random().toString(36).slice(2, 7);
    svg.innerHTML = '<defs><linearGradient id="' + gid + '" x1="6.48568" y1="0" x2="123.228" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#FA3939"/><stop offset="0.5" stop-color="#F39C0D"/><stop offset="1" stop-color="#16B364"/></linearGradient></defs>' +
      '<path d="M6.48568 64.8568A58.3711 58.3711 0 0 1 123.228 64.8568" pathLength="100" fill="none" stroke="url(#' + gid + ')" stroke-width="12.9714" stroke-dasharray="100 100"/>';
    box.style.position = box.style.position || 'absolute';
    box.appendChild(svg);
    vEl.style.visibility = 'hidden';
    var path = svg.querySelector('path');
    var num = $$('p', g.parentElement).filter(function (p) { return p.textContent.trim() === m[1]; })[0];
    var needle = g.querySelector('[data-name="Needle"]');
    if (needle) needle.style.transformOrigin = '0% 100%';
    var st = { base: v, v: v, max: max, path: path, num: num, needle: needle };
    path.style.strokeDashoffset = 100 - v / max * 100;
    return st;
  }).filter(Boolean);
  function animGauge(G, from, to, dur, delay) {
    G.path.animate([{ strokeDashoffset: 100 - from / G.max * 100 }, { strokeDashoffset: 100 - to / G.max * 100 }], { duration: dur, delay: delay || 0, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    if (G.needle) {
      var ang = function (x) { return 'rotate(' + ((x - G.base) / G.max * 180) + 'deg)'; };
      G.needle.animate([{ transform: ang(from) }, { transform: ang(to) }], { duration: dur, delay: delay || 0, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    }
    if (G.num) {
      var t0 = performance.now() + (delay || 0);
      (function step(now) {
        var k = Math.min(1, Math.max(0, (now - t0) / dur)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        G.num.textContent = String(Math.round(from + (to - from) * e));
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    }
  }
  function growGauges(card, delay, partial) {
    gauges.forEach(function (G) {
      if (!card.contains(G.path)) return;
      if (!partial) { animGauge(G, 0, G.v, 1300, delay + 150); return; }
      var nv = G.v;
      if (typeof DEMO !== 'undefined' && DEMO) { nv = Math.max(0, Math.min(G.max, Math.round(G.base + (Math.random() * 2 - 1) * G.max * 0.08))); }
      if (nv !== G.v) { animGauge(G, G.v, nv, 900, 0); if (G.num) flash(G.num, nv > G.v ? 'up' : 'down'); G.v = nv; }
    });
  }

  /* Line charts: on data update the curves bend to the new values instead of redrawing from the left */
  function pointEls(card) {
    return $$('img', card).filter(function (el) {
      if (!el.closest('[data-name^="Series"],[data-name^="DataPoint"],[data-name^="Point"]')) return false;
      var r = el.getBoundingClientRect(); return r.width >= 3 && r.width <= 16 && r.height >= 3 && r.height <= 16;
    }).filter(function (el, i, all) { return !all.some(function (o) { return o !== el && el.contains(o); }); });
  }
  function parsePath(d) {
    var segs = [], re = /([MLHVCSQTZmlhvcsqtz])([^MLHVCSQTZmlhvcsqtz]*)/g, m;
    while ((m = re.exec(d))) segs.push([m[1], (m[2].match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number)]);
    return segs;
  }
  function setupMorph(card) {
    if (card.__morph !== undefined) return card.__morph;
    card.__morph = null;
    var pts = pointEls(card);
    if (pts.length < 4) return null;
    var M = { pts: [], layers: [], ready: false };
    pts.forEach(function (el) {
      var host = el.closest('[data-name^="DataPoints"],[data-name^="Series"],[data-name^="Point"]');
      var r = rectIn(el);
      M.pts.push({ el: el, key: host ? nameOf(host) : '', x: r.x + r.w / 2, y: r.y + r.h / 2, d: 0, d0: 0, d1: 0 });
    });
    var series = {};
    M.pts.forEach(function (p) { (series[p.key] = series[p.key] || []).push(p); });
    M.series = Object.keys(series).map(function (k) { return series[k].sort(function (a, b) { return a.x - b.x; }); });
    var plot = M.pts.reduce(function (a, p) { return { y0: Math.min(a.y0, p.y), y1: Math.max(a.y1, p.y) }; }, { y0: 1e9, y1: -1e9 });
    var gridEl = card.querySelector('[data-name="Plot"],[data-name="ChartAndAxis"]');
    M.h = gridEl ? rectIn(gridEl).h : Math.max(60, plot.y1 - plot.y0);
    var imgs = $$('img, svg', card).filter(function (el) {
      if (el.tagName.toLowerCase() === 'svg' && (el.parentElement.closest('svg') || el.closest('[data-name="Donut"]'))) return false;
      if (pts.indexOf(el) >= 0) return false;
      var host = el.closest('[data-name]'); var n = host ? nameOf(host) : '';
      if (!/^(Series|Area|Line)/.test(n)) return false;
      var r = el.getBoundingClientRect(); return r.width > 60;
    });
    var jobs = imgs.map(function (img) {
      if (img.tagName.toLowerCase() === 'svg') {
        var vb0 = (img.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
        if (vb0.length !== 4) return Promise.resolve();
        img.style.overflow = 'visible';
        var ps0 = $$('path', img).map(function (p) { var d = p.getAttribute('d') || ''; return /[a-z]/.test(d.replace(/e[-+]?\d/gi, '')) ? null : { el: p, segs: parsePath(d) }; }).filter(Boolean);
        if (ps0.length) M.layers.push({ svg: img, vb: vb0, r: rectIn(img), paths: ps0 });
        return Promise.resolve();
      }
      var src = img.getAttribute('src');
      return (svgCache[src] || (svgCache[src] = fetch(src).then(function (r) { return r.text(); }).catch(function () { return ''; }))).then(function (t) {
        if (!t || !img.isConnected) return;
        var doc = new DOMParser().parseFromString(t, 'image/svg+xml'), svg = doc.documentElement;
        if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
        var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number); if (vb.length !== 4) return;
        var r = rectIn(img);
        svg = document.importNode(svg, true);
        svg.setAttribute('class', img.getAttribute('class') || ''); svg.style.overflow = 'visible';
        img.replaceWith(svg);
        var paths = $$('path', svg).map(function (p) { var d = p.getAttribute('d') || ''; return /[a-z]/.test(d.replace(/e[-+]?\d/gi, '')) ? null : { el: p, segs: parsePath(d) }; }).filter(Boolean);
        if (paths.length) M.layers.push({ svg: svg, vb: vb, r: r, paths: paths });
      });
    });
    Promise.all(jobs).then(function () { regroup(M); bindLayers(M); M.ready = true; });
    card.__morph = M;
    return M;
  }
  function serAt(arr, x) {
    var i = 0; while (i < arr.length - 1 && arr[i + 1].x < x) i++;
    var a = arr[i], b = arr[Math.min(i + 1, arr.length - 1)];
    var t = b.x === a.x ? 0 : Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x))); t = t * t * (3 - 2 * t);
    return { y: a.y + (b.y - a.y) * t, d: a.d + (b.d - a.d) * t };
  }
  function layerPoly(L) {
    var sx = L.r.w / L.vb[2], sy = L.r.h / L.vb[3], bottom = L.vb[1] + L.vb[3] - 0.6, pts = [];
    L.paths.forEach(function (P) { P.segs.forEach(function (sg) { var v = sg[1]; if (sg[0] === 'H' || sg[0] === 'V' || sg[0] === 'Z' || v.length < 2) return; var x = v[v.length - 2], y = v[v.length - 1]; if (y >= bottom) return; pts.push({ x: L.r.x + (x - L.vb[0]) * sx, y: L.r.y + (y - L.vb[1]) * sy }); }); });
    return pts.sort(function (a, b) { return a.x - b.x; });
  }
  function regroup(M) {
    var lines = M.layers.filter(function (L) { var h = L.svg.closest('[data-name]'); return !/^Area/.test(h ? nameOf(h) : ''); });
    if (lines.length < 2) return;
    var polys = lines.map(layerPoly);
    var groups = lines.map(function () { return []; });
    M.pts.forEach(function (p) {
      var bi = -1, bd = 1e9;
      polys.forEach(function (poly, i) {
        if (!poly.length) return;
        var y = serAt(poly, p.x).y, d = Math.abs(y - p.y);
        if (d < bd) { bd = d; bi = i; }
      });
      if (bi >= 0 && bd < 30) groups[bi].push(p);
    });
    var ng = [];
    groups.forEach(function (g, i) { if (g.length < 2) return; g.sort(function (a, b) { return a.x - b.x; }); ng.push(g); lines[i].__ser = g; });
    if (ng.length) M.series = ng;
  }
  function bindLayers(M) {
    M.layers.forEach(function (L) {
      if (L.__ser) { L.series = L.__ser; return; }
      var sx = L.r.w / L.vb[2], sy = L.r.h / L.vb[3], bottom = L.vb[1] + L.vb[3] - 0.6, bi = -1, bs = 1e18;
      M.series.forEach(function (arr, si) {
        var sum = 0, n = 0;
        L.paths.forEach(function (P) { P.segs.forEach(function (sg) { var v = sg[1]; if (sg[0] === 'H' || sg[0] === 'V' || sg[0] === 'Z') return; for (var i = 0; i + 1 < v.length; i += 2) { if (v[i + 1] >= bottom) continue; var X = L.r.x + (v[i] - L.vb[0]) * sx, Y = L.r.y + (v[i + 1] - L.vb[1]) * sy; sum += Math.abs(Y - serAt(arr, X).y); n++; } }); });
        if (n && sum / n < bs) { bs = sum / n; bi = si; }
      });
      L.series = bi >= 0 && bs < 40 ? M.series[bi] : null;
    });
  }
  function deltaAt(M, x, y, arrOnly) {
    if (arrOnly) return serAt(arrOnly, x).d;
    var best = 0, bd = 1e9;
    M.series.forEach(function (arr) {
      if (!arr.length) return;
      var i = 0; while (i < arr.length - 1 && arr[i + 1].x < x) i++;
      var a = arr[i], b = arr[Math.min(i + 1, arr.length - 1)];
      var t = b.x === a.x ? 0 : Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x)));
      t = t * t * (3 - 2 * t);
      var ys = a.y + (b.y - a.y) * t, ds = a.d + (b.d - a.d) * t, dd = Math.abs(y - ys);
      if (dd < bd) { bd = dd; best = ds; }
    });
    return bd < 60 ? best : 0;
  }
  function applyMorph(M) {
    M.layers.forEach(function (L) {
      var sx = L.r.w / L.vb[2], sy = L.r.h / L.vb[3], bottom = L.vb[1] + L.vb[3] - 0.6;
      L.paths.forEach(function (P) {
        var cx = 0, cy = 0, out = '';
        P.segs.forEach(function (sg) {
          var c = sg[0], n = sg[1].slice();
          var ty = function (x, y) { if (y >= bottom || !L.series) return y; return y + deltaAt(M, L.r.x + (x - L.vb[0]) * sx, L.r.y + (y - L.vb[1]) * sy, L.series) / sy; };
          if (c === 'H' && L.series && cy < bottom) { var hx = n.slice(); n = []; hx.forEach(function (x) { n.push(x, ty(x, cy)); }); cx = hx[hx.length - 1]; c = 'L'; }
          else if (c === 'H') { cx = n[n.length - 1]; }
          else if (c === 'V') { cy = n[n.length - 1]; n = n.map(function (y) { return ty(cx, y); }); }
          else if (c !== 'Z') { var oy = n[n.length - 1]; for (var i = 0; i + 1 < n.length; i += 2) { n[i + 1] = ty(n[i], n[i + 1]); } if (n.length >= 2) { cx = n[n.length - 2]; cy = oy; } }
          out += c + n.map(function (v) { return +v.toFixed(3); }).join(' ');
        });
        P.el.setAttribute('d', out);
      });
    });
    M.pts.forEach(function (p) {
      var t = p.el.parentElement && p.el.parentElement.classList.contains('occ-ping') ? p.el.parentElement : p.el;
      t.style.transform = p.d ? 'translateY(' + p.d.toFixed(2) + 'px)' : '';
    });
  }
  function morphCard(card) {
    var M = setupMorph(card);
    if (!M) return false;
    if (!M.ready) return true;
    var amp = M.h * 0.06;
    M.series.forEach(function (arr) {
      var w = 0;
      arr.forEach(function (p) { w = w * 0.5 + (Math.random() * 2 - 1); p.d0 = p.d; p.d1 = Math.max(-amp, Math.min(amp, w * amp * 0.7)); });
    });
    var t0 = performance.now(), dur = 1000;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      M.pts.forEach(function (p) { p.d = p.d0 + (p.d1 - p.d0) * e; });
      applyMorph(M);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
    return true;
  }

  /* Donuts: rebuilt as live SVG arcs so segment sizes can ease to new values */
  function setupDonut(dn) {
    if (dn.__dn !== undefined) return dn.__dn;
    dn.__dn = null;
    var D = { segs: [], ready: false };
    var R = rectIn(dn), cx = R.w / 2, cy = R.h / 2;
    var layers = Array.prototype.filter.call(dn.children, function (c) { return !/Center/i.test(nameOf(c)) && (c.tagName === 'IMG' || c.querySelector('img')); });
    var jobs = layers.map(function (c) {
      var img = c.tagName === 'IMG' ? c : c.querySelector('img'), src = img.getAttribute('src');
      return (svgCache[src] || (svgCache[src] = fetch(src).then(function (r) { return r.text(); }).catch(function () { return ''; }))).then(function (t) {
        var doc = new DOMParser().parseFromString(t || '<x/>', 'image/svg+xml'), svg = doc.documentElement;
        if (!svg || svg.nodeName.toLowerCase() !== 'svg') return;
        var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number); if (vb.length !== 4) return;
        var path = svg.querySelector('path'); if (!path) return;
        var r = rectIn(img), sx = r.w / vb[2], sy = r.h / vb[3];
        var nums = []; parsePath(path.getAttribute('d') || '').forEach(function (sg) { var v = sg[1]; if (/[CSQ]/i.test(sg[0])) { var st = /C/i.test(sg[0]) ? 6 : 4; for (var i = st - 2; i + 1 < v.length; i += st) nums.push([v[i], v[i + 1]]); } else for (var i = 0; i + 1 < v.length; i += 2) nums.push([v[i], v[i + 1]]); });
        var angs = [], rads = [];
        nums.forEach(function (q) { var x = r.x - R.x + (q[0] - vb[0]) * sx - cx, y = r.y - R.y + (q[1] - vb[1]) * sy - cy; rads.push(Math.hypot(x, y)); angs.push(Math.atan2(y, x)); });
        if (!angs.length) return;
        var gAll = t.match(/<(linear|radial)Gradient[\s\S]*?<\/(linear|radial)Gradient>/g) || [''], g1 = gAll[gAll.length - 1];
        var stops = (g1.match(/stop-color="([^"]+)"/g) || []).map(function (m) { return m.split('"')[1]; });
        var fillM = t.match(/fill="(#[0-9a-fA-F]{6}|white)"/);
        var deg = angs.map(function (a) { return (a * 180 / Math.PI + 450) % 360; }); // 0 = top, clockwise
        var sorted = deg.slice().sort(function (a, b) { return a - b; }), gap = 0, gi = 0;
        for (var i = 0; i < sorted.length; i++) { var nx = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 360, g = nx - sorted[i]; if (g > gap) { gap = g; gi = i; } }
        var start = (sorted[(gi + 1) % sorted.length]) % 360, sweep = 360 - gap;
        D.segs.push({ c: c, img: img, start: start, sweep: sweep, ro: Math.max.apply(null, rads), ri: Math.min.apply(null, rads), stops: stops.length ? stops : [fillM ? fillM[1] : '#999'], track: sweep > 350 || /track/i.test(nameOf(c)) || (fillM && fillM[1].toLowerCase() === 'white') });
      });
    });
    Promise.all(jobs).then(function () {
      var live = D.segs.filter(function (g) { return !g.track; });
      if (!live.length) return;
      var ro = Math.min(Math.min(R.w, R.h) / 2, Math.max.apply(null, D.segs.map(function (g) { return g.ro; }))), ri = Math.min.apply(null, D.segs.map(function (g) { return g.ri; }));
      var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + R.w + ' ' + R.h);
      svg.style.cssText = 'position:absolute;left:0;top:0;width:' + R.w + 'px;height:' + R.h + 'px;overflow:visible;pointer-events:none';
      var defs = '';
      live.forEach(function (g, i) {
        g.id = 'occD' + Math.random().toString(36).slice(2, 7);
        defs += '<linearGradient id="' + g.id + '" x1="0" y1="0" x2="1" y2="1">' + g.stops.map(function (c, j, a) { return '<stop offset="' + (a.length > 1 ? j / (a.length - 1) : 0) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>';
      });
      svg.innerHTML = '<defs>' + defs + '</defs>' + live.map(function (g) { return '<path fill="url(#' + g.id + ')"/>'; }).join('');
      var paths = svg.querySelectorAll('path');
      live.forEach(function (g, i) { g.path = paths[i]; g.s0 = g.start; g.w0 = g.sweep; g.cur = { s: g.start, w: g.sweep }; g.c.style.visibility = 'hidden'; });
      var center = Array.prototype.filter.call(dn.children, function (c) { return /Center/i.test(nameOf(c)); })[0];
      dn.insertBefore(svg, center || null);
      D.svg = svg; D.live = live; D.cx = cx; D.cy = cy; D.ro = ro; D.ri = ri; D.ready = true;
      var card = dn.closest('.occ-card') || dn.parentElement;
      D.pcts = $$('p', card).filter(function (p) { return /^\(?\d+(?:[.,]\d+)?%\)?$/.test(p.textContent.trim()); });
      D.pcts.forEach(function (p) { p.setAttribute('data-orig', p.textContent.trim()); });
      drawDonut(D);
    });
    dn.__dn = D;
    return D;
  }
  function arcPath(cx, cy, ro, ri, a0, sw) {
    sw = Math.max(0.01, Math.min(359.99, sw));
    var p = function (r, a) { var t = (a - 90) * Math.PI / 180; return (cx + r * Math.cos(t)).toFixed(2) + ' ' + (cy + r * Math.sin(t)).toFixed(2); };
    var big = sw > 180 ? 1 : 0, a1 = a0 + sw;
    return 'M' + p(ro, a0) + 'A' + ro + ' ' + ro + ' 0 ' + big + ' 1 ' + p(ro, a1) + 'L' + p(ri, a1) + 'A' + ri + ' ' + ri + ' 0 ' + big + ' 0 ' + p(ri, a0) + 'Z';
  }
  function drawDonut(D) { D.live.forEach(function (g) { g.path.setAttribute('d', arcPath(D.cx, D.cy, D.ro, D.ri, g.cur.s, g.cur.w)); }); }
  function morphDonut(card) {
    $$('[data-name="Donut"]', card).forEach(function (dn) {
      var D = setupDonut(dn); if (!D || !D.ready) return;
      var live = D.live, totalW = live.reduce(function (a, g) { return a + g.w0; }, 0);
      var gapTotal = live.length > 1 ? 360 - totalW : 0;
      var targets;
      if (live.length === 1) { var g = live[0]; var w = Math.max(20, Math.min(355, g.w0 * (1 + (Math.random() * 2 - 1) * 0.08))); targets = [{ s: g.s0, w: w }]; }
      else {
        var ws = live.map(function (g) { return g.w0 * (1 + (Math.random() * 2 - 1) * 0.15); }), sum = ws.reduce(function (a, b) { return a + b; }, 0);
        ws = ws.map(function (w) { return w / sum * totalW; });
        var order = live.map(function (g, i) { return i; }).sort(function (a, b) { return live[a].s0 - live[b].s0; });
        var gapEach = gapTotal / live.length, s0 = live[order[0]].s0;
        targets = []; order.forEach(function (i) { targets[i] = { s: s0, w: ws[i] }; s0 += ws[i] + gapEach; });
      }
      var from = live.map(function (g) { return { s: g.cur.s, w: g.cur.w }; }), t0 = performance.now(), dur = 900;
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        live.forEach(function (g, i) { g.cur = { s: from[i].s + (targets[i].s - from[i].s) * e, w: from[i].w + (targets[i].w - from[i].w) * e }; });
        drawDonut(D);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
      // percentages shown in the card follow the arcs
      var base = live.map(function (g) { return live.length === 1 ? g.w0 / 360 * 100 : g.w0 / totalW * 100; });
      var next = targets.map(function (tg) { return live.length === 1 ? tg.w / 360 * 100 : tg.w / totalW * 100; });
      D.pcts.forEach(function (p) {
        var o = p.getAttribute('data-orig'), ov = numOf(o), bi = -1, bd = 1e9;
        base.forEach(function (b, i) { var d = Math.abs(b - ov); if (d < bd) { bd = d; bi = i; } });
        if (bi < 0 || bd > 1.5) return;
        var dec = (o.match(/[.,](\d+)/) || [0, ''])[1].length, nv = next[bi].toFixed(dec);
        if (/,/.test(o)) nv = nv.replace('.', ',');
        p.textContent = o.replace(/\d+(?:[.,]\d+)?/, nv);
      });
    });
  }

  /* Columns / bars: on data update every bar eases from its current length to the new one */
  function buildBars(card) {
    var bm = barModel(card), groups = [];
    if (bm) {
      /* a full-height wrapper holding the bar and its label: scale the bar itself, the label rides on top */
      bm.marks.forEach(function (k) {
        var kids = Array.prototype.slice.call(k.el.children), bar = kids.filter(function (c) { return c.tagName === 'DIV'; })[0], lp = kids.filter(function (c) { return c.tagName === 'P'; })[0];
        if (!bar || !lp || kids.length !== 2) return;
        var rb = rectIn(bar), rw = rectIn(k.el);
        if (rb.h >= rw.h * 0.98) return;
        k.el = bar; k.rc = rb; k.lbl = k.lbl || lp;
      });
      var byG = {};
      bm.marks.forEach(function (k) { (byG[k.g] = byG[k.g] || []).push(k); });
      Object.keys(byG).forEach(function (g) {
        var ms = byG[g].filter(function (k, i, a) { return a.findIndex(function (o) { return o.el === k.el; }) === i; });
        var v = bm.vert, stacked = false;
        for (var i = 0; i < ms.length && !stacked; i++) for (var j = i + 1; j < ms.length; j++) {
          var a = ms[i].rc, b = ms[j].rc;
          var ov = v ? Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) : Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ov > Math.min(v ? a.w : a.h, v ? b.w : b.h) * 0.5) { stacked = true; break; }
        }
        var u = ms.reduce(function (o, k) { return { x0: Math.min(o.x0, k.rc.x), y0: Math.min(o.y0, k.rc.y), x1: Math.max(o.x1, k.rc.x + k.rc.w), y1: Math.max(o.y1, k.rc.y + k.rc.h) }; }, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
        var units = stacked ? [ms] : ms.map(function (k) { return [k]; });
        units.forEach(function (unit) {
          var uu = unit.reduce(function (o, k) { return { x0: Math.min(o.x0, k.rc.x), y0: Math.min(o.y0, k.rc.y), x1: Math.max(o.x1, k.rc.x + k.rc.w), y1: Math.max(o.y1, k.rc.y + k.rc.h) }; }, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
          unit.forEach(function (k) { k.el.style.transformOrigin = v ? '50% ' + (uu.y1 - k.rc.y) + 'px' : (uu.x0 - k.rc.x) + 'px 50%'; });
          var lbls = unit.map(function (k) {
            if (k.lbl) return k.lbl;
            var sb = k.el.nextElementSibling, nm = nameOf(k.el).split(':').pop().trim();
            if (sb && sb.tagName === 'P' && nm && sb.textContent.trim() === nm) return sb;
            var own = /:/.test(nameOf(k.el)) ? numOf(nameOf(k.el).split(':').pop()) : null;
            var cp = own != null && Array.prototype.filter.call(k.el.children, function (c) { return c.tagName === 'P' && numOf(c.textContent) === own; })[0];
            if (cp) return cp;
            var pn = k.el.parentElement && nameOf(k.el.parentElement), pv = pn && /:/.test(pn) ? numOf(pn.split(':').pop()) : null;
            return sb && sb.tagName === 'P' && pv != null && numOf(sb.textContent) === pv ? sb : null;
          }).filter(function (p, i, a) { return p && a.indexOf(p) === i; });
          lbls.forEach(function (p) { if (!p.hasAttribute('data-orig')) p.setAttribute('data-orig', p.textContent.trim()); });
          groups.push({ els: unit.map(function (k) { return k.el; }), v: v, len: v ? uu.y1 - uu.y0 : uu.x1 - uu.x0, lbls: lbls, k: 1 });
        });
      });
    }
    $$('[data-name^="Row - "]', card).forEach(function (row) {
      var segs = $$('div', row).filter(function (d) { var q = d.getBoundingClientRect(); return q.width > q.height && d.children.length === 0 && getComputedStyle(d).backgroundImage !== 'none'; });
      if (!segs.length) return;
      var x0 = Math.min.apply(null, segs.map(function (d) { return rectIn(d).x; }));
      segs.forEach(function (d) { d.style.transformOrigin = (x0 - rectIn(d).x) + 'px 50%'; });
      groups.push({ els: segs, v: false, len: 0, lbls: [], k: 1 });
    });
    return groups.length ? groups : null;
  }
  function scaleBars(card) {
    var G = card.__bars || (card.__bars = buildBars(card));
    if (!G) return false;
    G.forEach(function (g) {
      var k = 1 + (Math.random() * 2 - 1) * 0.1;
      g.lbls.forEach(function (p) { var b = numOf(p.getAttribute('data-orig')); if (/%/.test(p.getAttribute('data-orig')) && b * k > 100) k = 100 / b; });
      var from = g.k, fn = g.v ? 'scaleY' : 'scaleX';
      g.els.forEach(function (el) { el.animate([{ transform: fn + '(' + from + ')' }, { transform: fn + '(' + k + ')' }], { duration: 900, easing: EASE, fill: 'forwards' }); });
      g.lbls.forEach(function (p) {
        var o = p.getAttribute('data-orig'), b = numOf(o), mv = g.v ? 'translateY' : 'translateX', sg = g.v ? -1 : 1;
        p.animate([{ transform: mv + '(' + (sg * (from - 1) * g.len) + 'px)' }, { transform: mv + '(' + (sg * (k - 1) * g.len) + 'px)' }], { duration: 900, easing: EASE, fill: 'forwards' });
        var t0 = performance.now();
        (function step(now) {
          var e = Math.min(1, (now - t0) / 900), q = 1 - Math.pow(1 - e, 3), val = b * (from + (k - from) * q);
          var txt = fmtLike(o, val); if (txt) p.textContent = txt;
          if (e < 1) requestAnimationFrame(step);
        })(t0);
      });
      g.k = k;
    });
    return true;
  }

  function growBars(card, delay, partial) {
    growGauges(card, delay, partial);
    if (partial) { scaleBars(card); morphCard(card); morphDonut(card); return; }
    var bm = barModel(card);
    if (bm) bm.marks.forEach(function (k, i) {
      var v = k.rc.h >= k.rc.w;
      var from = v ? (partial ? 'inset(18% 0 0 0)' : 'inset(100% 0 0 0)') : (partial ? 'inset(0 18% 0 0)' : 'inset(0 100% 0 0)');
      k.el.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }],
        { duration: partial ? 600 : 1100, delay: delay + (partial ? 0 : 150 + (i % 24) * 35), easing: EASE, fill: 'backwards' });
    });
    if (!partial && bm && bm.vert) $$('p', card).filter(function (p) { return !inHeader(card, p) && NUM.test(p.textContent.trim()); }).forEach(function (p) {
      var r = rectIn(p); if (bm.marks.some(function (k) { return r.x + r.w / 2 >= k.rc.x - 6 && r.x + r.w / 2 <= k.rc.x + k.rc.w + 6 && r.y < k.rc.y; }))
        p.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: delay + 900, easing: EASE, fill: 'backwards' });
    });
    $$('[data-name^="Row - "] div', card).filter(function (d) { if (bm && bm.marks.some(function (k) { return k.el === d; })) return false; var q = d.getBoundingClientRect(); return q.width > q.height && getComputedStyle(d).backgroundImage !== 'none' && d.children.length === 0; }).forEach(function (d, i) {
      d.animate([{ clipPath: partial ? 'inset(0 15% 0 0)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
        { duration: partial ? 600 : 900, delay: delay + (partial ? 0 : 120 + i * 40), easing: EASE, fill: 'backwards' });
    });
    if (partial && morphCard(card)) return;
    if (card.querySelector('[data-name="DataPoint"]')) $$('[data-name="Plot"] > [data-name="Area"],[data-name="Plot"] > [data-name="Line"]', card).forEach(function (s) {
      s.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: partial ? 900 : 1400, delay: delay + 150, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'backwards' });
    });
    $$('[data-name="Plot"] > [data-name="DataPoint"]', card).forEach(function (d, i, all) {
      d.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: delay + 150 + (partial ? 900 : 1400) * (i + 1) / all.length, easing: EASE, fill: 'backwards' });
    });
    $$('[data-name^="Series"],[data-name="Area 1"],[data-name="Area 2"]', card).forEach(function (s) {
      s.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: partial ? 900 : 1400, delay: delay + 150, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'backwards' });
    });
    $$('[data-name="Donut"]', card).forEach(function (dn) {
      Array.prototype.forEach.call(dn.children, function (d) {
      if (/Center/i.test(nameOf(d)) || d.querySelector('p')) return;
      var R = dn.getBoundingClientRect(), r = d.getBoundingClientRect(), sc = scale();
      d.style.setProperty('--occ-cx', ((R.left + R.width / 2 - r.left) / sc) + 'px');
      d.style.setProperty('--occ-cy', ((R.top + R.height / 2 - r.top) / sc) + 'px');
      d.classList.add('occ-radial');
      d.animate([{ '--occ-a': partial ? '300deg' : '0deg' }, { '--occ-a': '360deg' }], { duration: partial ? 700 : 1300, delay: delay + 100, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'backwards' });
      });
    });
  }

  var extra = $$('[data-name^="Chart - "]').filter(function (c) {
    if (c.querySelector('[data-name="Chart Header"]')) return false;
    if (cards.some(function (k) { return k.contains(c) || c.contains(k); })) return false;
    var r = c.getBoundingClientRect(); return r.width > 150 && r.height > 150 && c.querySelector('[data-name="DataPoint"]');
  }).map(function (c) { return c.closest('[data-name="Card"]') || c; });
  extra.forEach(function (card) {
    var plot = card.querySelector('[data-name="Plot"]'); if (!plot) return;
    var pts = $$('[data-name="DataPoint"]', plot);
    var on = null;
    plot.addEventListener('mousemove', function (ev) {
      var best = null, bd = 1e9;
      pts.forEach(function (p) { var r = p.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - ev.clientX); if (d < bd) { bd = d; best = p; } });
      if (!best) return;
      var pr = rectIn(plot), br = rectIn(best);
      guide.style.cssText = 'left:' + (br.x + br.w / 2) + 'px;top:' + pr.y + 'px;height:' + pr.h + 'px'; guide.classList.add('on');
      if (on !== best) { if (on) on.classList.remove('occ-pt-on'); on = best; best.classList.add('occ-pt-on'); }
    });
    plot.addEventListener('mouseleave', function () { guide.classList.remove('on'); if (on) on.classList.remove('occ-pt-on'); on = null; });
  });

  var KPIs = $$('[data-name^="KPI - "]');
  var head = pinEl;
  var sections = $$('[data-name^="Section - "]').concat($$('[data-name="Cảnh báo thời tiết"]'));

  if (!reduce) {
    if (head) head.animate([{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
    $$('[data-name^="Heading - "],[data-name^="Section heading"]').forEach(function (h) {
      h.animate([{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE, fill: 'backwards' });
    });
  }

  var units = KPIs.concat(cards).concat(extra).concat($$('[data-name="Chart - 2D Fleet Map"]'));
  units.concat($$('[data-name^="Card - "]')).forEach(function (u) { u.classList.add('occ-card'); });
  if (!reduce && 'IntersectionObserver' in window) {
    var sr0 = stage.getBoundingClientRect();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var c = en.target, r = c.getBoundingClientRect();
        var d = c.__first ? Math.min(600, Math.max(0, (r.left - sr0.left) * 0.12 + (r.top - sr0.top) * 0.08)) : 0;
        c.animate([{ opacity: 0, transform: 'translateY(18px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: d, easing: EASE, fill: 'backwards' });
        if (/^KPI - /.test(nameOf(c))) kpiNumbers(c).forEach(function (p) { setTimeout(function () { countUp(p); }, d); });
        else if (nameOf(c) === 'Chart - 2D Fleet Map') {
          $$('img', c).slice(0, 1).forEach(function (m) { m.animate([{ transform: 'scale(1.06)', filter: 'blur(4px)' }, { transform: 'none', filter: 'none' }], { duration: 1400, delay: d, easing: EASE, fill: 'backwards' }); });
        } else growBars(c, d, false);
      });
    }, { threshold: 0.35 });
    var vh = innerHeight;
    units.forEach(function (u) { u.__first = u.getBoundingClientRect().top < vh; io.observe(u); });
  }

  /* Data update: refresh every 60 s (or click LIVE) — cards pulse, numbers re-count, charts re-grow */
  function inView(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  /* aircraft resources: a few aircraft change each update and flash in their tag colour */
  var acPool = null;
  function updateAircraft() {
    if (!DEMO) return;
    var acs = $$('[data-name^="Aircraft - "]');
    if (!acs.length) return;
    if (!acPool) acPool = acs.map(function (a) { return { name: a.getAttribute('data-name'), html: a.innerHTML }; });
    var tagged = acPool.filter(function (x) { return /data-name="Chip - /.test(x.html); });
    var n = 1 + Math.floor(Math.random() * 2);
    for (var k = 0; k < n; k++) {
      var a = acs[Math.floor(Math.random() * acs.length)], src = (tagged.length && Math.random() < 0.8 ? tagged : acPool)[Math.floor(Math.random() * (tagged.length || acPool.length))];
      if (!src || src.html === a.innerHTML) continue;
      (function (a, src, d) {
        setTimeout(function () {
          a.innerHTML = src.html; a.setAttribute('data-name', src.name);
          var chip = a.querySelector('[data-name^="Chip - "]'), col = 'rgba(46,144,250,.9)';
          if (chip) {
            var cs = getComputedStyle(chip), bg = cs.backgroundColor;
            col = (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) ? bg : cs.borderTopColor;
            if (!reduce) chip.animate([{ filter: 'brightness(1.6)' }, { filter: 'brightness(1.3)', offset: .25 }, { filter: 'none' }], { duration: 1400, easing: 'ease-out' });
          }
          if (!reduce) a.animate([
            { boxShadow: '0 0 0 0 ' + col + ', inset 0 0 0 1px ' + col },
            { boxShadow: '0 0 0 3px ' + col + ', inset 0 0 12px ' + col, offset: .2 },
            { boxShadow: '0 0 0 0 transparent, inset 0 0 0 1px ' + col, offset: .6 },
            { boxShadow: '0 0 0 0 transparent, inset 0 0 0 0 transparent' }], { duration: 1800, easing: 'ease-out' });
        }, d);
      })(a, src, 200 + k * 350);
    }
  }
  /* PC/TV đang làm nhiệm vụ bay: realtime counts move a little each update; bar, chips and % follow */
  function tweenNum(el, a, b, fmt) {
    if (reduce || a === b) { el.textContent = fmt(b); return; }
    var t0 = performance.now();
    (function st(now) { var k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(a + (b - a) * e)); if (k < 1) requestAnimationFrame(st); })(t0);
  }
  function updateCrew() {
    if (!DEMO) return;
    $$('[data-name="Chart - PC/TV đang làm nhiệm vụ bay"] [data-name^="Block - "]').forEach(function (blk, bi) {
      var bar = blk.querySelector('[data-name="Bar"]'); if (!bar) return;
      var segs = Array.prototype.filter.call(bar.children, function (c) { return /^[^:]+:\s*\d+/.test(nameOf(c)); });
      if (segs.length < 2) return;
      var vals = segs.map(function (g) { return +nameOf(g).split(':')[1]; });
      if (!blk.__base) blk.__base = vals.slice();
      var nv = vals.map(function (v, i) { var b0 = blk.__base[i], dl = Math.round(b0 * (Math.random() * 2 - 1) * 0.06); if (!dl) dl = Math.random() < .5 ? -1 : 1; return Math.max(1, b0 + dl); });
      var tot = nv.reduce(function (a, b) { return a + b; }, 0), oldTot = vals.reduce(function (a, b) { return a + b; }, 0);
      var gap = parseFloat(getComputedStyle(bar).columnGap) || 0, bw = bar.clientWidth - gap * (segs.length - 1);
      segs.forEach(function (g, i) {
        var key = nameOf(g).split(':')[0];
        g.setAttribute('data-name', key + ': ' + nv[i]);
        if (i === segs.length - 1) return;
        g.style.transition = reduce ? '' : 'width .9s cubic-bezier(.65,0,.35,1)';
        g.style.width = (bw * nv[i] / tot).toFixed(1) + 'px';
      });
      var ps = Array.prototype.filter.call(blk.children, function (c) { return c.tagName === 'P'; });
      var totP = ps.filter(function (q) { return /^\d[\d.,]*$/.test(q.textContent.trim()); })[0];
      setTimeout(function () {
        if (totP) { tweenNum(totP, oldTot, tot, String); flash(totP, tot === oldTot ? 'new' : tot > oldTot ? 'up' : 'down'); }
        $$('[data-name="Chips"] [data-name="Status"] p', blk).forEach(function (q, i) {
          if (i >= nv.length) return; var m = q.textContent.trim().match(/^(\S+)\s+(\d+)$/); if (!m) return;
          tweenNum(q, +m[2], nv[i], function (v) { return m[1] + ' ' + v; });
          if (+m[2] !== nv[i]) lfChip(q.closest('[data-name="Status"]'), null);
        });
        $$('[data-name="Caption"] p', blk).forEach(function (q, i) {
          if (i >= nv.length) return; var m = q.textContent.trim().match(/^[\d.]+%\s*(.*)$/); if (!m) return;
          q.textContent = (nv[i] / tot * 100).toFixed(1) + '% ' + m[1];
        });
      }, 150 + bi * 120);
    });
  }
  /* LF các đường trục: each column eases to its new LF, the value label rides on top of the bar, TB recalculated */
  function updateRoutes() {
    if (!DEMO) return;
    $$('[data-name^="Route · "]').forEach(function (rt, ri) {
      var cols = $$('[data-name^="LF chiều"]', rt), vals = [];
      cols.forEach(function (col) {
        var kids = Array.prototype.slice.call(col.children);
        var gap = kids.filter(function (k) { return /^Khoảng trống/.test(nameOf(k)); })[0];
        var fill = kids.filter(function (k) { return /^Chiều/.test(nameOf(k)); })[0];
        var lab = kids.filter(function (k) { return /^Giá trị/.test(nameOf(k)); })[0];
        if (!gap || !fill) return;
        var cur = col.__v != null ? col.__v : numOf(nameOf(fill).split(' ').pop());
        if (col.__b == null) col.__b = cur;
        var nv = Math.max(30, Math.min(100, Math.round(col.__b + (Math.random() * 2 - 1) * 6)));
        col.__v = nv; vals.push(nv);
        var tr = reduce ? '' : 'flex-grow .9s cubic-bezier(.65,0,.35,1)';
        gap.style.transition = tr; fill.style.transition = tr;
        gap.style.flexGrow = 100 - nv; fill.style.flexGrow = nv;
        if (lab) {
          lab.style.transition = reduce ? '' : 'bottom .9s cubic-bezier(.65,0,.35,1), top .9s cubic-bezier(.65,0,.35,1)';
          lab.style.bottom = (nv + 0.79) + '%'; lab.style.top = (100 - nv - 5.51) + '%';
          var lp = lab.querySelector('p'); if (lp) tweenNum(lp, cur, nv, function (v) { return v + '%'; });
        }
      });
      var tb = Array.prototype.filter.call(rt.children, function (c) { return c.tagName === 'P' && /^TB:/.test(c.textContent.trim()); })[0];
      if (tb && vals.length) tb.textContent = 'TB: ' + (vals.reduce(function (a, b) { return a + b; }, 0) / vals.length).toFixed(1) + '%';
    });
  }
  /* OTP sân bay: an airport blinks while both its OTP đi and OTP đến are under target */
  function otpMiss() {
    $$('[data-name="Sân bay - cuộn"]').forEach(function (sc) {
      var plot = sc.closest('[data-name="Vùng biểu đồ"]') || sc.parentElement, tg = {};
      $$('[data-name^="MT OTP "]', plot).forEach(function (t) { var m = nameOf(t).match(/^MT (OTP \S+) ([\d.]+)%/); if (m) tg[m[1]] = +m[2]; });
      Array.prototype.forEach.call(sc.children, function (g) {
        var v = {};
        $$('[data-name*=" - OTP "]', g).forEach(function (b) {
          var key = (nameOf(b).match(/ - (OTP \S+):/) || [])[1], lp = b.querySelector('p');
          if (key) v[key] = numOf(lp ? lp.textContent : nameOf(b).split(':').pop());
        });
        var miss = tg['OTP đi'] != null && tg['OTP đến'] != null && v['OTP đi'] < tg['OTP đi'] && v['OTP đến'] < tg['OTP đến'];
        g.classList.toggle('occ-miss', !!miss);
      });
    });
  }
  otpMiss();
  function refresh() {
    updateAircraft();
    setTimeout(otpMiss, 1300);
    updateCrew();
    updateRoutes();
    var live = document.querySelector('[data-name="Live indicator"]');
    if (live && !reduce) live.animate([{ boxShadow: '0 0 0 0 rgba(0,202,101,.6)' }, { boxShadow: '0 0 0 8px rgba(0,202,101,0)' }], { duration: 900, easing: 'ease-out' });
    var tablesAll = $$('[data-name^="Row"]').filter(isTableRow)
      .map(function (r) { return r.parentElement; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
    tablesAll.forEach(function (t) { if (!units.some(function (u) { return inView(u) && u.contains(t); })) flashTable(t); });
    var vis = units.filter(inView);
    vis.forEach(function (c, i) {
      var d = i * 60;
      setTimeout(function () {
        if (reduce) return;
        if (/^KPI - /.test(nameOf(c))) kpiNumbers(c).forEach(function (p) { countUp(p, 0.9); });
        else if (nameOf(c) !== 'Chart - 2D Fleet Map') {
          growBars(c, 0, true);

          flashTable(c);
        }
      }, d);
    });
  }
  var DEMO = location.hash !== '#static';
  /* Table updates: rows flash blue when new data arrives, cells flash green (up) / red (down) like a stock board */
  function tableRows(card) { return $$('[data-name^="Row"]', card).filter(isTableRow); }
  function flash(el, kind) {
    var cls = 'occ-f-' + kind;
    el.classList.remove('occ-f-up', 'occ-f-down', 'occ-f-new'); void el.offsetWidth; el.classList.add(cls);
    clearTimeout(el.__ft); el.__ft = setTimeout(function () { el.classList.remove(cls); }, 1600);
  }
  function numOf(t) { var m = String(t).replace(/\s/g, '').match(/[+\-]?\d[\d.,]*/); if (!m) return null; var n = m[0]; if (/^[+\-]?\d{1,3}([.,]\d{3})+$/.test(n)) n = n.replace(/[.,]/g, ''); else n = n.replace(',', '.'); return parseFloat(n); }
  function setCell(cell, text) {
    var p = cell.matches('p') ? cell : $$('p', cell).pop();
    if (!p) return;
    var a = numOf(p.textContent), b = numOf(text);
    p.textContent = text;
    var tgt = p.closest('[data-name^="TOSS_Table cell"]') || p;
    var kind = a == null || b == null || a === b ? 'new' : (b > a ? 'up' : 'down');
    p.classList.remove('occ-t-up', 'occ-t-down');
    var chip = p.closest('[data-name$="Status"],[data-name^="Badge"]');
    if (chip && tgt.contains(chip) && chip !== tgt) { lfChip(chip, b); return; }
    flash(tgt, kind);
    if (kind !== 'new') p.classList.add(kind === 'up' ? 'occ-t-up' : 'occ-t-down');
  }
  /* a value shown inside a chip keeps the chip's own text colour; an LF % chip takes the style of its LF band */
  function lfChip(chip, v) {
    if (/%/.test(chip.textContent) && v != null && /Status/.test(nameOf(chip))) {
      var band = Math.min(9, Math.floor(v / 10));
      var tpl = $$('[data-name$="Status"]').filter(function (c) {
        if (c === chip) return false; var t = c.textContent.trim(); if (!/^\d+(\.\d+)?%$/.test(t)) return false;
        var o = c.querySelector('p'); var ov = numOf((o && o.getAttribute('data-orig')) || t);
        return ov != null && Math.min(9, Math.floor(ov / 10)) === band;
      })[0];
      if (tpl) {
        var a = [chip].concat($$('*', chip)), b2 = [tpl].concat($$('*', tpl));
        if (a.length === b2.length) a.forEach(function (e, i) {
          e.setAttribute('class', b2[i].getAttribute('class') || '');
          if (b2[i].getAttribute('style') != null) e.setAttribute('style', b2[i].getAttribute('style')); else e.removeAttribute('style');
          if (e.getAttribute('data-name') !== b2[i].getAttribute('data-name') && b2[i].getAttribute('data-name')) e.setAttribute('data-name', b2[i].getAttribute('data-name'));
        });
      }
    }
    if (reduce) return;
    var col = getComputedStyle(chip).borderTopColor;
    chip.animate([
      { filter: 'brightness(1.5)' }, { filter: 'brightness(1.25)', offset: .25 }, { filter: 'none' }], { duration: 1400, easing: 'ease-out' });
  }
  var NUMCELL = /^([+\-]?)(\d{1,3}(?:([.,])\d{3})+|\d+)(?:([.,])(\d+))?(\s*%?)$/;
  function fmtLike(orig, v) {
    var m = orig.match(NUMCELL); if (!m) return null;
    var sign = m[1], thou = m[3] || '', dsep = m[4] || '', dec = m[5] ? m[5].length : 0, tail = m[6] || '';
    var neg = v < 0, x = Math.abs(v).toFixed(dec).split('.');
    var ip = thou ? x[0].replace(/\B(?=(\d{3})+(?!\d))/g, thou) : x[0];
    return (neg ? '-' : (sign === '+' ? '+' : '')) + ip + (dec ? (dsep || '.') + x[1] : '') + tail;
  }
  function flashTable(card) {
    if (!DEMO) return;
    var cells = [];
    tableRows(card).forEach(function (r) {
      $$('[data-name^="TOSS_Table cell"] p', r).forEach(function (p) {
        var t = (p.getAttribute('data-orig') || p.textContent).trim();
        if (p.previousElementSibling || p.nextElementSibling) return;
        if (/^\+/.test(t)) return;
        if (NUMCELL.test(t) && numOf(t) !== 0) cells.push(p);
      });
    });
    /* status chips: switch one chip per table to another status already used in that table, flash in its own colour */
    var cols = {};
    tableRows(card).forEach(function (r) {
      var cellsR = $$('[data-name^="TOSS_Table cell"]', r).filter(function (c) { return !c.parentElement.closest('[data-name^="TOSS_Table cell"]'); });
      cellsR.forEach(function (cell, ci) {
        $$('[data-name="Status"]', cell).forEach(function (c) { if (c.querySelector('p')) (cols[ci] = cols[ci] || []).push(c); });
      });
    });
    var colKeys = Object.keys(cols).filter(function (k) {
      var set = {}; cols[k].forEach(function (c) { set[c.textContent.trim()] = 1; }); return Object.keys(set).length > 1 && !cols[k].some(function (c) { return /VIP|Ferry/i.test(c.textContent); });
    });
    if (colKeys.length) {
      var chips = cols[colKeys[Math.floor(Math.random() * colKeys.length)]];
      var kinds = {}; chips.forEach(function (c) { var t = c.textContent.trim(); if (!kinds[t]) kinds[t] = c; });
      var names = Object.keys(kinds);
      var pick = chips[Math.floor(Math.random() * chips.length)], cur = pick.textContent.trim();
      var others = names.filter(function (k) { return k !== cur; }), donor = kinds[others[Math.floor(Math.random() * others.length)]];
      setTimeout(function () {
        pick.className = donor.className; pick.setAttribute('style', donor.getAttribute('style') || ''); pick.innerHTML = donor.innerHTML;
        var col = getComputedStyle(pick).borderTopColor || getComputedStyle(pick).color;
        if (!reduce) pick.animate([
          { filter: 'brightness(1.6)' }, { filter: 'brightness(1.3)', offset: .25 }, { filter: 'none' }], { duration: 1400, easing: 'ease-out' });
        var cell = pick.closest('[data-name^="TOSS_Table cell"]'); if (cell) flash(cell, 'new');
      }, 400);
    }
    /* new record: push a row in at the top, highlight it, drop the last row so the table keeps its size */
    var trs = tableRows(card).filter(function (r) { return r.parentElement === (tableRows(card)[0] || {}).parentElement; });
    var okRows = trs.length >= 3 && trs.every(function (r, i) {
      var q = r.getBoundingClientRect(), f = trs[0].getBoundingClientRect();
      if (Math.abs(q.left - f.left) > 2 || Math.abs(q.width - f.width) > 2 || q.width < q.height * 3) return false;
      if (i && q.top <= trs[i - 1].getBoundingClientRect().top) return false;
      var cs = $$('[data-name^="TOSS_Table cell"]', r).filter(function (c) { return !c.parentElement.closest('[data-name^="TOSS_Table cell"]'); });
      return cs.length >= 2 && cs[1].getBoundingClientRect().left > cs[0].getBoundingClientRect().left + 4;
    });
    if (okRows && !card.__pool) card.__pool = trs.map(function (r) { return r.cloneNode(true); });
    if (okRows && Math.random() < 0.6 && !card.__inserting) {
      card.__inserting = 1;
      var last = trs[trs.length - 1];
      card.__pi = ((card.__pi == null ? card.__pool.length : card.__pi) - 1 + card.__pool.length) % card.__pool.length;
      var row = card.__pool[card.__pi].cloneNode(true);
      row.classList.remove('occ-f-new', 'occ-f-up', 'occ-f-down', 'occ-row-on');
      $$('.occ-f-new,.occ-f-up,.occ-f-down,.occ-t-up,.occ-t-down', row).forEach(function (e) { e.classList.remove('occ-f-new', 'occ-f-up', 'occ-f-down', 'occ-t-up', 'occ-t-down'); });
      var hgt = last.getBoundingClientRect().height / scale();
      trs[0].parentElement.insertBefore(row, trs[0]);
      row.classList.add('occ-row-new');
      setTimeout(function () { row.classList.remove('occ-row-new'); }, 2600);
      if (!reduce) {
        row.animate([{ height: '0px', opacity: 0 }, { height: hgt + 'px', opacity: 1 }], { duration: 500, easing: EASE });
        last.style.overflow = 'hidden';
        var a = last.animate([{ height: hgt + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 500, easing: EASE, fill: 'forwards' });
        a.onfinish = function () { last.remove(); card.__inserting = 0; };
      } else { last.remove(); card.__inserting = 0; }
    }
    var n = Math.min(8, Math.max(2, Math.ceil(cells.length * 0.3)));
    cells.sort(function () { return Math.random() - 0.5; }).slice(0, n).forEach(function (p, i) {
      if (!p.hasAttribute('data-orig')) p.setAttribute('data-orig', p.textContent.trim());
      var t = p.getAttribute('data-orig'), base = numOf(t);
      var m = t.match(NUMCELL), dec = m && m[5] ? m[5].length : 0;
      var step = Math.max(Math.pow(10, -dec), Math.abs(base) * (0.01 + Math.random() * 0.05));
      var v = base + (Math.random() < 0.5 ? -1 : 1) * step;
      if (base > 0 && v < 0) v = base;
      var nv = fmtLike(t, v); if (!nv || nv === p.textContent.trim()) return;
      setTimeout(function () { setCell(p, nv); }, 300 + i * 180);
    });
  }

  /* Live feel: the latest point of every line series pulses */
  cards.forEach(function (card) {
    var hosts = {};
    $$('img', card).forEach(function (img) {
      var h = img.closest('[data-name^="DataPoints"],[data-name^="Series"]'); if (!h) return;
      var r = img.getBoundingClientRect(); if (r.width < 3 || r.width > 16) return;
      var k = nameOf(h); if (!hosts[k] || r.left > hosts[k].r.left) hosts[k] = { img: img, r: r };
    });
    Object.keys(hosts).forEach(function (k) {
      var w = hosts[k].img.parentElement; if (!w) return;
      w.classList.add('occ-ping');
      if (reduce || w.querySelector(':scope > .occ-ring')) return;
      var ring = document.createElement('span'); ring.className = 'occ-ring';
      var col = getComputedStyle(w).getPropertyValue('--occ-ring'); if (col) ring.style.borderColor = col;
      w.appendChild(ring);
      /* every ring runs on the document clock, so all pulses across charts stay in step */
      var an = ring.animate([{ transform: 'scale(1)', opacity: .7 }, { transform: 'scale(2.8)', opacity: 0 }], { duration: 1600, easing: 'ease-out', iterations: Infinity });
      an.startTime = 0;
    });
  });

  var liveBtn = document.querySelector('[data-name="Live indicator"]');
  if (liveBtn) { liveBtn.style.cursor = 'pointer'; liveBtn.title = 'Cập nhật dữ liệu'; liveBtn.addEventListener('click', refresh); }
  setTimeout(function () { cards.concat(extra).forEach(setupMorph); $$('[data-name="Donut"]').forEach(setupDonut); }, 2500);
  var every = 5000;
  setInterval(function () { if (document.visibilityState === 'visible') refresh(); }, every);
  window.OCC = { refresh: refresh, theme: applyTheme, setCell: setCell, flashRow: function (row) { flash(row, 'new'); } };
})();
