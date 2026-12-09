(function () {
  var KEYS = {
    mode: 'frosty-theme',
    palette: 'frosty-palette',
    amoled: 'frosty-amoled',
    anim: 'frosty-anim',
    glass: 'frosty-glass'
  };
  var PALETTES = [
    'mono', 'mint', 'emerald', 'lime', 'gold', 'amber', 'orange', 'coral', 'rose', 'crimson',
    'magenta', 'violet', 'indigo', 'sky', 'cyan', 'teal', 'sand', 'cocoa', 'slate'
  ];
  var MODES = ['dark', 'light', 'auto'];
  var GLASS = ['liquid', 'frost', 'off'];
  var root = document.documentElement;
  var dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var listeners = [];

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
  }

  function load() {
    var mode = read(KEYS.mode);
    var pal = read(KEYS.palette);
    var anim = read(KEYS.anim);
    var glass = read(KEYS.glass);
    return {
      mode: MODES.indexOf(mode) !== -1 ? mode : 'dark',
      palette: PALETTES.indexOf(pal) !== -1 ? pal : 'mono',
      amoled: read(KEYS.amoled) === '1',
      anim: anim === null ? !(reduced && reduced.matches) : anim !== 'off',
      glass: GLASS.indexOf(glass) !== -1 ? glass : 'liquid'
    };
  }

  var state = load();

  function resolved() {
    if (state.mode === 'auto') return dark && !dark.matches ? 'light' : 'dark';
    return state.mode;
  }

  function apply() {
    root.setAttribute('data-mode', state.mode);
    root.setAttribute('data-theme', resolved());
    root.setAttribute('data-palette', state.palette);
    root.setAttribute('data-amoled', state.amoled ? '1' : '0');
    root.setAttribute('data-anim', state.anim ? 'on' : 'off');
    root.setAttribute('data-glass', state.glass);
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) {}
    }
  }

  function set(key, value) {
    if (key === 'mode' && MODES.indexOf(value) !== -1) { state.mode = value; write(KEYS.mode, value); }
    else if (key === 'palette' && PALETTES.indexOf(value) !== -1) { state.palette = value; write(KEYS.palette, value); }
    else if (key === 'amoled') { state.amoled = !!value; write(KEYS.amoled, value ? '1' : '0'); }
    else if (key === 'anim') { state.anim = !!value; write(KEYS.anim, value ? 'on' : 'off'); }
    else if (key === 'glass' && GLASS.indexOf(value) !== -1) { state.glass = value; write(KEYS.glass, value); }
    else return;
    apply();
  }

  if (dark && dark.addEventListener) {
    dark.addEventListener('change', function () { if (state.mode === 'auto') apply(); });
  }


  // glass: liquid bends the backdrop with an SVG displacement map, frosted only blurs
  var NS = 'http://www.w3.org/2000/svg';
  var items = new Map();
  var seq = 0;
  var svg = null;
  var defs = null;
  var observer = null;

  function detect() {
    if (!window.CSS || !CSS.supports) return false;
    if (!CSS.supports('backdrop-filter', 'blur(2px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(2px)')) return false;
    var m = /Chrome\/(\d+)/.exec(navigator.userAgent);
    if (!m || parseInt(m[1], 10) < 90) return false;
    try { return !!document.createElement('canvas').getContext('2d'); } catch (e) { return false; }
  }

  var supported = detect();

  function ensureSvg() {
    if (svg) return;
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;';
    defs = document.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }

  // displacement map: pulls the backdrop inward along the rim, so the edge bends like a lens
  function bake(w, h, radius, bevel) {
    var sw = Math.max(8, Math.round(w / 2));
    var sh = Math.max(8, Math.round(h / 2));
    var k = sw / w;
    var rr = Math.min(radius, w / 2, h / 2) * k;
    var bv = Math.max(2, bevel * k);
    var canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    var ctx = canvas.getContext('2d');
    var img = ctx.createImageData(sw, sh);
    var d = img.data;
    var hx = sw / 2 - rr;
    var hy = sh / 2 - rr;
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var px = x + 0.5 - sw / 2;
        var py = y + 0.5 - sh / 2;
        var qx = Math.abs(px) - hx;
        var qy = Math.abs(py) - hy;
        var ox = Math.max(qx, 0);
        var oy = Math.max(qy, 0);
        var len = Math.sqrt(ox * ox + oy * oy);
        var depth = rr - (len + Math.min(Math.max(qx, qy), 0));
        var m = depth >= bv ? 0 : Math.pow(1 - Math.max(depth, 0) / bv, 2);
        var nx;
        var ny;
        if (qx > 0 && qy > 0) {
          nx = (px < 0 ? -1 : 1) * qx / (len || 1);
          ny = (py < 0 ? -1 : 1) * qy / (len || 1);
        } else if (qx > qy) {
          nx = px < 0 ? -1 : 1;
          ny = 0;
        } else {
          nx = 0;
          ny = py < 0 ? -1 : 1;
        }
        var i = (y * sw + x) * 4;
        d[i] = 128 - nx * m * 127;
        d[i + 1] = 128 - ny * m * 127;
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function buildFilter(id, w, h, scale, href) {
    var f = document.createElementNS(NS, 'filter');
    f.setAttribute('id', id);
    f.setAttribute('x', '0');
    f.setAttribute('y', '0');
    f.setAttribute('width', '1');
    f.setAttribute('height', '1');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    f.setAttribute('primitiveUnits', 'userSpaceOnUse');
    var im = document.createElementNS(NS, 'feImage');
    im.setAttribute('x', '0');
    im.setAttribute('y', '0');
    im.setAttribute('width', String(w));
    im.setAttribute('height', String(h));
    im.setAttribute('preserveAspectRatio', 'none');
    im.setAttribute('result', 'map');
    im.setAttribute('href', href);
    var dm = document.createElementNS(NS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic');
    dm.setAttribute('in2', 'map');
    dm.setAttribute('scale', String(scale));
    dm.setAttribute('xChannelSelector', 'R');
    dm.setAttribute('yChannelSelector', 'G');
    f.appendChild(im);
    f.appendChild(dm);
    return f;
  }

  function mode() { return root.getAttribute('data-glass'); }

  function paint(el, rec) {
    var on = supported && mode() === 'liquid' && rec.ready;
    var value = on ? 'blur(' + rec.blur + 'px) url(#' + rec.id + ') saturate(1.6)' : '';
    el.style.webkitBackdropFilter = value;
    el.style.backdropFilter = value;
  }

  function rebuild(el, rec) {
    var w = Math.round(el.offsetWidth);
    var h = Math.round(el.offsetHeight);
    if (w < 24 || h < 24) {
      rec.ready = false;
      paint(el, rec);
      return;
    }
    if (rec.w === w && rec.h === h && rec.ready) {
      paint(el, rec);
      return;
    }
    var radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || Math.min(w, h) / 2;
    var href = bake(w, h, radius, rec.bevel);
    ensureSvg();
    if (rec.node && rec.node.parentNode) rec.node.parentNode.removeChild(rec.node);
    rec.node = buildFilter(rec.id, w, h, rec.scale, href);
    defs.appendChild(rec.node);
    rec.w = w;
    rec.h = h;
    rec.ready = true;
    paint(el, rec);
  }

  function schedule(el, rec) {
    if (rec.raf) return;
    rec.raf = requestAnimationFrame(function () {
      rec.raf = 0;
      if (items.has(el)) rebuild(el, rec);
    });
  }

  function attach(el, opts) {
    if (!supported || !el || items.has(el)) return;
    opts = opts || {};
    var rec = {
      id: 'fxlg' + (++seq),
      bevel: opts.bevel || 18,
      scale: opts.scale || 30,
      blur: opts.blur || 8,
      ready: false, w: 0, h: 0, node: null, raf: 0
    };
    items.set(el, rec);
    if (!observer && window.ResizeObserver) {
      observer = new ResizeObserver(function (entries) {
        entries.forEach(function (en) {
          var r = items.get(en.target);
          if (r) schedule(en.target, r);
        });
      });
    }
    if (observer) observer.observe(el);
    schedule(el, rec);
  }

  function detach(el) {
    var rec = items.get(el);
    if (!rec) return;
    if (observer) observer.unobserve(el);
    if (rec.node && rec.node.parentNode) rec.node.parentNode.removeChild(rec.node);
    el.style.webkitBackdropFilter = '';
    el.style.backdropFilter = '';
    items.delete(el);
  }

  function sync() {
    if (!supported && mode() === 'liquid') root.setAttribute('data-glass', 'frost');
    items.forEach(function (rec, el) { paint(el, rec); });
  }

  function init() {
    sync();
    var nodes = document.querySelectorAll('[data-lg]');
    for (var i = 0; i < nodes.length; i++) {
      attach(nodes[i], { bevel: parseFloat(nodes[i].getAttribute('data-lg')) || 18 });
    }
  }

  window.FrostyTheme = {
    palettes: PALETTES,
    modes: MODES,
    glass: GLASS,
    get: function () { return { mode: state.mode, theme: resolved(), palette: state.palette, amoled: state.amoled, anim: state.anim, glass: state.glass }; },
    set: set,
    onChange: function (fn) { listeners.push(fn); }
  };

  listeners.push(sync);

  window.FrostyGlass = { attach: attach, detach: detach, supported: supported };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  apply();
})();
