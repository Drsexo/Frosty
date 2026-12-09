// Frosty WebUI engine: bindings, backend calls, state and windows. Markup lives in index.html, styling in style.css.

var FX = (function () {
  'use strict';

  var MODDIR = '/data/adb/modules/Frosty';
  var PREFS  = MODDIR + '/config/user_prefs';

  var state = { prefs: {}, categories: {} };
  var busy = false;
  var pollTimer = null;
  var logs = [];
  var cbCounter = 0;
  var hooks = { render: [], view: [], log: [], ready: [] };
  var modalStack = [];
  var historyPushCount = 0;

  // ── bridge ──

  function ksuAvailable() {
    return typeof ksu !== 'undefined' && typeof ksu.exec === 'function';
  }

  var demo = !ksuAvailable();

  function uid() { return 'cb_' + Date.now() + '_' + (cbCounter++); }

  var EXEC_TIMEOUT_MS = 600000;

  function nextPaint() {
    return new Promise(function (resolve) {
      var done = false;
      function fin() { if (!done) { done = true; resolve(); } }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { setTimeout(fin, 30); });
      setTimeout(fin, 200);
    });
  }

  function spawnExec(cmd) {
    return new Promise(function (resolve, reject) {
      var name = uid(), out = [], err = [], done = false;
      var timer = setTimeout(function () { fin(function () { reject(new Error('exec timeout')); }); }, EXEC_TIMEOUT_MS);
      function fin(fn) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        delete window[name];
        fn();
      }
      window[name] = {
        stdout: { emit: function (ev, line) { out.push(line); } },
        stderr: { emit: function (ev, line) { err.push(line); } },
        emit: function (ev, arg) {
          if (ev !== 'exit') return;
          setTimeout(function () {
            fin(function () { resolve({ errno: arg, stdout: out.join('\n'), stderr: err.join('\n') }); });
          }, 50);
        }
      };
      try {
        ksu.spawn(cmd, '[]', '{}', name);
      } catch (e) {
        fin(function () { reject(e); });
      }
    });
  }

  function exec(cmd, opts, long) {
    if (long && !demo) {
      if (typeof ksu.spawn === 'function') return spawnExec(cmd);
      return nextPaint().then(function () { return exec(cmd, opts); });
    }
    return new Promise(function (resolve, reject) {
      if (demo) { resolve(demoExec(cmd)); return; }
      var name = uid();
      var timer = setTimeout(function () {
        delete window[name];
        reject(new Error('exec timeout'));
      }, EXEC_TIMEOUT_MS);
      window[name] = function (errno, stdout, stderr) {
        clearTimeout(timer);
        delete window[name];
        resolve({ errno: errno, stdout: stdout || '', stderr: stderr || '' });
      };
      try {
        ksu.exec(cmd, JSON.stringify(opts || {}), name);
      } catch (e) {
        clearTimeout(timer);
        delete window[name];
        reject(e);
      }
    });
  }

  async function run(cmd, long) {
    var r = await exec(cmd, undefined, long);
    return (r.stdout || '').trim();
  }

  async function runStrict(cmd) {
    var r = await exec(cmd);
    if (r.errno !== 0) throw new Error(r.stderr || 'exit ' + r.errno);
    return (r.stdout || '').trim();
  }

  async function runJSON(cmd, long) {
    var r = await exec(cmd, undefined, long);
    var raw = (r.stdout || '').trim();
    if (r.errno !== 0 && !raw) {
      throw new Error('exit ' + r.errno + (r.stderr ? ': ' + r.stderr.substring(0, 200) : ''));
    }
    try { return JSON.parse(raw); }
    catch (e) {
      var lines = raw.split('\n');
      for (var i = lines.length - 1; i >= 0; i--) {
        var ln = lines[i].trim();
        if (ln.charAt(0) !== '{' && ln.charAt(0) !== '[') continue;
        try {
          var parsed = JSON.parse(ln);
          var noise = lines.slice(0, i).join(' ').trim();
          if (noise) log('Unexpected script output: ' + noise.substring(0, 160), 'warn');
          return parsed;
        } catch (e2) { break; }
      }
      throw new Error('Bad JSON: ' + raw.substring(0, 120));
    }
  }

  function esc(s) { return String(s).replace(/'/g, "'\\''"); }
  function escSed(s) { return String(s).replace(/[\\|&]/g, '\\$&'); }

  // ── demo bridge (browser preview, no root) ──

  var DEMO_PKGS = [
    'com.google.android.gms', 'com.google.android.gsf', 'com.android.vending',
    'com.google.android.googlequicksearchbox', 'com.google.android.apps.photos',
    'com.google.android.youtube', 'com.google.android.apps.maps', 'com.google.android.gm',
    'com.google.android.apps.messaging', 'com.google.android.dialer',
    'com.whatsapp', 'com.facebook.katana', 'com.instagram.android',
    'com.spotify.music', 'org.telegram.messenger', 'com.discord',
    'com.twitter.android', 'com.reddit.frontpage', 'com.amazon.mShop.android.shopping',
    'com.netflix.mediaclient', 'com.paypal.android.p2pmobile', 'com.skype.raider',
    'com.snapchat.android', 'com.spotify.music.dogfood', 'org.mozilla.firefox',
    'com.brave.browser', 'com.termux', 'com.sync.TODO_APP', 'mark.via.gp'
  ];

  function demoPrefsText() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('frosty_demo_prefs') || '{}'); } catch (e) {}
    var base = {
      ENABLE_KERNEL_TWEAKS: 1, ENABLE_SYSTEM_PROPS: 0, ENABLE_BLUR_DISABLE: 0,
      ENABLE_LOG_KILLING: 0, ENABLE_KILL_TRACKING: 1, ENABLE_RAM_OPTIMIZER: 1,
      MULTITASK_ENABLED: 1,
      ENABLE_DEEP_DOZE: 1, DEEP_DOZE_LEVEL: 'moderate', RAM_OPT_LEVEL: 'moderate',
      ENABLE_GMS_ISOLATOR: 0, GMS_ISOLATOR_LEVEL: 'minimum',
      MULTITASK_PROFILE: 'balanced', ENABLE_BATTERY_SAVER: 0,
      BSS_SOUNDTRIGGER_DISABLED: 0, BSS_FULLBACKUP_DEFERRED: 0, BSS_KEYVALUEBACKUP_DEFERRED: 0,
      BSS_FORCE_STANDBY: 0, BSS_FORCE_BG_CHECK: 0, BSS_SENSORS_DISABLED: 0, BSS_GPS_MODE: 0,
      BSS_DATASAVER: 0, BSS_MAX_REFRESH: 0,
      ENABLE_CUSTOM_APP_DOZE: 0, ENABLE_SCREEN_OFF_OPT: 0,
      SOO_KILL_WIFI: 0, SOO_KILL_BT: 0, SOO_KILL_DATA: 0, SOO_KILL_LOCATION: 0,
      SOO_KILL_SENSORS: 0, SOO_KILL_PANEL_LPM: 0, SOO_CONN_DELAY: 5,
      SOO_RESTORE_ON_UNLOCK: 1, SOO_RAM_CLEAN_MODE: 'off', SOO_RAM_CLEAN_DELAY: 5,
      DISABLE_TELEMETRY: 1, DISABLE_BACKGROUND: 1, DISABLE_LOCATION: 0,
      DISABLE_CONNECTIVITY: 0, DISABLE_CLOUD: 0, DISABLE_PAYMENTS: 0,
      DISABLE_WEARABLES: 0, DISABLE_GAMES: 0
    };
    for (var k in saved) base[k] = saved[k];
    return Object.keys(base).map(function (k) { return k + '=' + base[k]; }).join('\n');
  }

  function demoExec(cmd) {
    var out = '', errno = 0;
    if (cmd.indexOf('cat ' + PREFS) === 0) {
      out = demoPrefsText();
    } else if (cmd.indexOf('module.prop') !== -1) {
      out = 'id=Frosty\nname=Frosty\nversion=demo\nauthor=Drsexo\ndescription=Demo preview mode - no root bridge detected';
    } else if (cmd === 'sh ' + MODDIR + '/scripts/frosty.sh list_wl 2>/dev/null') {
      out = '{"status":"ok","packages":[]}';
    } else if (cmd.indexOf('list_ram_wl') !== -1) {
      out = '{"status":"ok","packages":[]}';
    } else if (cmd.indexOf('app_doze.sh list') !== -1) {
      out = '{"status":"ok","packages":[]}';
    } else if (cmd.indexOf('app_doze.sh scan') !== -1) {
      out = DEMO_PKGS.slice(0, 12).join('\n');
    } else if (cmd.indexOf('list_backups') !== -1) {
      out = '[{"name":"frosty_20260829_101530.json","path":"' + MODDIR + '/backups/frosty_20260829_101530.json"},{"name":"frosty_20260701_220001.json","path":"' + MODDIR + '/backups/frosty_20260701_220001.json"}]';
    } else if (cmd.indexOf('list_bug_reports') !== -1) {
      out = '[{"name":"frosty_bug_20260830_2115.log","path":"' + MODDIR + '/logs/frosty_bug_20260830_2115.log"}]';
    } else if (cmd.indexOf(' && echo OK;') !== -1) {
      out = 'OK';
    } else if (cmd.indexOf('frosty.sh export') !== -1) {
      out = MODDIR + '/backups/frosty_20260903_120000.json';
    } else if (cmd.indexOf('frosty.sh freeze ') !== -1 || (cmd.indexOf('frosty.sh freeze') !== -1)) {
      out = 'Disabled: 42\nRe-enabled: 0\nFailed: 0';
    } else if (cmd.indexOf('frosty.sh stock') !== -1) {
      out = 'Re-enabled: 42\nFailed: 0';
    } else if (cmd.indexOf('ram_clean_poll') !== -1) {
      out = '{"running":false,"apps":23,"freed":1184}';
    } else if (cmd.indexOf('ram_clean ') !== -1) {
      out = '{"status":"started"}';
    } else if (cmd.indexOf('cad_needs_reboot') !== -1) {
      out = '0';
    } else if (cmd.indexOf('add_wl') !== -1 || cmd.indexOf('remove_wl') !== -1 ||
               cmd.indexOf('add_ram_wl') !== -1 || cmd.indexOf('remove_ram_wl') !== -1 ||
               cmd.indexOf('app_doze.sh add') !== -1 || cmd.indexOf('app_doze.sh remove') !== -1) {
      out = '{"status":"ok"}';
    } else if (cmd.indexOf('gms_isolator.sh list') !== -1) {
      out = '{"status":"ok","packages":[]}';
    } else if (cmd.indexOf('gms_isolator.sh sync') !== -1) {
      out = '{"status":"ok","changed":0}';
    } else if (cmd.indexOf('app_doze.sh prune') !== -1) {
      out = '{"status":"ok","removed":0}';
    } else if (cmd.indexOf('app_doze.sh sync') !== -1) {
      out = '{"status":"ok","added":0,"removed":0,"reboot":0}';
    } else if (cmd.indexOf('frosty.sh set_delay') !== -1) {
      var dm = cmd.match(/set_delay ([A-Z_]+) ([0-9]+) ([0-9]+)/);
      var dt = dm ? parseInt(dm[2], 10) * 60 + parseInt(dm[3], 10) : 0;
      if (!dm || dt < 1 || dt > 1440) {
        out = '{"status":"error","message":"delay must be between 1 minute and 24 hours"}';
      } else {
        try {
          var dp = JSON.parse(localStorage.getItem('frosty_demo_prefs') || '{}');
          dp[dm[1]] = String(dt);
          localStorage.setItem('frosty_demo_prefs', JSON.stringify(dp));
        } catch (e) {}
        out = '{"status":"ok","minutes":' + dt + '}';
      }
    } else if (cmd.indexOf('frosty.sh import') !== -1) {
      out = 'OK';
    } else if (cmd.indexOf('sed -i') !== -1 || cmd.indexOf(">> '" + PREFS + "'") !== -1) {
      try {
        var m = cmd.match(/echo '([A-Z_]+)=([^']*)' >>/) ||
                cmd.match(/sed -i 's\|\^([A-Z_]+)=\.\*\|\1=([^|]*)\|'/) ||
                cmd.match(/([A-Z_]+)=([^']*)'/);
        if (m) {
          var sp = JSON.parse(localStorage.getItem('frosty_demo_prefs') || '{}');
          sp[m[1]] = m[2];
          localStorage.setItem('frosty_demo_prefs', JSON.stringify(sp));
        }
      } catch (e) {}
      out = '';
    } else {
      out = '{"status":"ok","applied":6,"restored":0,"failed":0,"skipped":0,"killed":7}';
    }
    return { errno: errno, stdout: out, stderr: '' };
  }

  // ── prefs schema (identical to original api.js) ──

  var PREF_MAP = {
    kernel_tweaks:   'ENABLE_KERNEL_TWEAKS',
    system_props:    'ENABLE_SYSTEM_PROPS',
    blur_disable:    'ENABLE_BLUR_DISABLE',
    log_killing:     'ENABLE_LOG_KILLING',
    kill_tracking:   'ENABLE_KILL_TRACKING',
    ram_optimizer:   'ENABLE_RAM_OPTIMIZER',
    multitask_enabled: 'MULTITASK_ENABLED',
    deep_doze:       'ENABLE_DEEP_DOZE',
    deep_doze_level: 'DEEP_DOZE_LEVEL',
    deep_doze_always: 'DEEP_DOZE_ALWAYS',
    gms_isolator:    'ENABLE_GMS_ISOLATOR',
    gms_isolator_level: 'GMS_ISOLATOR_LEVEL',
    ram_optimizer_level: 'RAM_OPT_LEVEL',
    battery_saver:              'ENABLE_BATTERY_SAVER',
    bss_soundtrigger_disabled:  'BSS_SOUNDTRIGGER_DISABLED',
    bss_fullbackup_deferred:    'BSS_FULLBACKUP_DEFERRED',
    bss_keyvaluebackup_deferred:'BSS_KEYVALUEBACKUP_DEFERRED',
    bss_force_standby:          'BSS_FORCE_STANDBY',
    bss_force_bg_check:         'BSS_FORCE_BG_CHECK',
    bss_sensors_disabled:       'BSS_SENSORS_DISABLED',
    bss_gps_mode:               'BSS_GPS_MODE',
    bss_datasaver:              'BSS_DATASAVER',
    bss_max_refresh:            'BSS_MAX_REFRESH',
    multitask_profile:          'MULTITASK_PROFILE',
    custom_app_doze:            'ENABLE_CUSTOM_APP_DOZE',
    screen_off_opt:             'ENABLE_SCREEN_OFF_OPT',
    soo_kill_wifi:              'SOO_KILL_WIFI',
    soo_kill_bt:                'SOO_KILL_BT',
    soo_kill_data:              'SOO_KILL_DATA',
    soo_kill_nfc:               'SOO_KILL_NFC',
    soo_kill_location:          'SOO_KILL_LOCATION',
    soo_conn_delay:             'SOO_CONN_DELAY',
    soo_restore_on_unlock:      'SOO_RESTORE_ON_UNLOCK',
    soo_ram_clean_mode:         'SOO_RAM_CLEAN_MODE',
    soo_ram_clean_delay:        'SOO_RAM_CLEAN_DELAY',
    soo_kill_sensors:           'SOO_KILL_SENSORS',
    soo_kill_panel_lpm:         'SOO_KILL_PANEL_LPM'
  };
  var CAT_MAP = {
    telemetry:    'DISABLE_TELEMETRY',
    background:   'DISABLE_BACKGROUND',
    location:     'DISABLE_LOCATION',
    connectivity: 'DISABLE_CONNECTIVITY',
    cloud:        'DISABLE_CLOUD',
    payments:     'DISABLE_PAYMENTS',
    wearables:    'DISABLE_WEARABLES',
    games:        'DISABLE_GAMES'
  };
  var ENUM_VALUES = {
    deep_doze_level:       ['minimum', 'moderate', 'maximum'],
    gms_isolator_level:    ['minimum', 'moderate', 'maximum'],
    ram_optimizer_level:   ['moderate', 'maximum'],
    multitask_profile: ['performance', 'balanced', 'powersaving'],
    soo_ram_clean_mode:    ['off', 'safe', 'aggressive', 'extreme']
  };

  async function getPrefs() {
    var prefRaw = await run('cat ' + PREFS + ' 2>/dev/null');
    var vals = {};
    if (prefRaw) {
      prefRaw.split('\n').forEach(function (line) {
        var eq = line.indexOf('=');
        if (eq > 0) {
          var k = line.substring(0, eq).trim();
          var v = line.substring(eq + 1).trim();
          if (k) vals[k] = v;
        }
      });
    }
    var BSS_DEFAULT_0 = {
      bss_soundtrigger_disabled: 0, bss_fullbackup_deferred: 0,
      bss_keyvaluebackup_deferred: 0, bss_sensors_disabled: 0
    };
    var SOO_DEFAULTS = { soo_restore_on_unlock: 1, soo_conn_delay: 5, soo_ram_clean_delay: 5 };
    var ENUM_DEFAULTS = {
      deep_doze_level: 'minimum', gms_isolator_level: 'minimum', ram_optimizer_level: 'moderate',
      multitask_profile: 'balanced', soo_ram_clean_mode: 'off'
    };
    var prefs = {};
    for (var pk in PREF_MAP) {
      var envKey = PREF_MAP[pk];
      if (ENUM_VALUES[pk]) {
        prefs[pk] = ENUM_VALUES[pk].indexOf(vals[envKey]) !== -1 ? vals[envKey] : ENUM_DEFAULTS[pk];
      } else if (BSS_DEFAULT_0[pk] !== undefined) {
        prefs[pk] = vals[envKey] !== undefined && vals[envKey] !== '' ? parseInt(vals[envKey]) : 0;
      } else if (SOO_DEFAULTS[pk] !== undefined) {
        prefs[pk] = vals[envKey] !== undefined && vals[envKey] !== '' ? parseInt(vals[envKey]) : SOO_DEFAULTS[pk];
      } else {
        prefs[pk] = parseInt(vals[envKey]) || 0;
      }
    }
    var cats = {};
    for (var ck in CAT_MAP) cats[ck] = parseInt(vals[CAT_MAP[ck]]) || 0;
    return { prefs: prefs, categories: cats };
  }

  async function setPref(key, value) {
    var envKey = PREF_MAP[key] || CAT_MAP[key];
    if (!envKey) return { status: 'error', message: 'Unknown key: ' + key };
    if (key === 'soo_conn_delay' || key === 'soo_ram_clean_delay') {
      var mins = parseInt(value, 10);
      if (!/^[0-9]+$/.test(String(value)) || !(mins >= 1)) return { status: 'error', message: t('soo_custom_invalid') };
      try {
        var dr = await runJSON(shc('frosty.sh', 'set_delay ' + envKey + ' ' + Math.floor(mins / 60) + ' ' + (mins % 60)));
        if (dr && dr.status === 'ok') return { status: 'ok' };
        return { status: 'error', message: (dr && dr.message) || t('err_backend') };
      } catch (err) {
        return { status: 'error', message: err.message };
      }
    }
    var val = String(value);
    if (ENUM_VALUES[key]) {
      if (ENUM_VALUES[key].indexOf(val) === -1) return { status: 'error', message: 'Invalid value for ' + key };
    } else if (!/^-?[0-9]+$/.test(val)) {
      return { status: 'error', message: 'Invalid value for ' + key };
    }
    var sedVal = esc(escSed(val));
    var cmd = "if grep -q '^" + envKey + "=' '" + PREFS + "' 2>/dev/null; then " +
      "sed -i 's|^" + envKey + "=.*|" + envKey + "=" + sedVal + "|' '" + PREFS + "'; " +
      "else echo '" + envKey + "=" + esc(val) + "' >> '" + PREFS + "'; fi";
    await run(cmd);
    return { status: 'ok' };
  }


  // ── i18n (identical mechanism to original app.js) ──

  var _strings = {};
  var _enStrings = {};
  var _lang = 'en';
  var RTL_LANGS = ['ar'];

  function t(key) {
    var s = _strings[key] || _enStrings[key] || key;
    return s.indexOf('{max}') === -1 ? s : s.replace(/\{max\}/g, counts().max);
  }

  function tf(key) {
    var s = t(key);
    var args = arguments;
    return s.replace(/{(\d+)}/g, function (_, i) {
      return args[parseInt(i) + 1] !== undefined ? args[parseInt(i) + 1] : '';
    });
  }

  var _TKEY_MAP = {
    kernel_tweaks: 'tgl_kernel', system_props: 'tgl_sysprops',
    blur_disable: 'tgl_blur', log_killing: 'tgl_logs',
    kill_tracking: 'tgl_tracking', ram_optimizer: 'tgl_ram_optimizer',
    multitask_enabled: 'multitask_title',
    deep_doze: 'tgl_deep_doze', battery_saver: 'tgl_bss',
    deep_doze_always: 'tgl_deep_doze_always',
    gms_isolator: 'tgl_gms_isolator',
    custom_app_doze: 'tgl_cad', screen_off_opt: 'tgl_soo',
    telemetry: 'cat_telemetry', background: 'cat_background',
    location: 'cat_location', connectivity: 'cat_connectivity',
    cloud: 'cat_cloud', payments: 'cat_payments',
    wearables: 'cat_wearables', games: 'cat_games'
  };
  function tkey(k) { return t(_TKEY_MAP[k] || k); }

  function trimGlyph(txt) { return String(txt).replace(/^[\u25B6\u25B8\u25BA\u25B7\s]+/, ''); }

  function applyStrings() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (_strings[key] || _enStrings[key]) {
        var txt = t(key);
        el.textContent = el.hasAttribute('data-i18n-trim') ? trimGlyph(txt) : txt;
      }
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-ph');
      if (_strings[key] || _enStrings[key]) el.placeholder = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      if (_strings[key] || _enStrings[key]) el.setAttribute('aria-label', t(key));
    });
    document.documentElement.lang = _lang;
    document.documentElement.dir = RTL_LANGS.indexOf(_lang) !== -1 ? 'rtl' : 'ltr';
  }

  async function loadLang(code) {
    try {
      var resp = await fetch('locales/strings/' + code + '.xml');
      if (!resp.ok) throw new Error('not found');
      var doc = new DOMParser().parseFromString(await resp.text(), 'application/xml');
      var map = {};
      doc.querySelectorAll('string').forEach(function (node) {
        map[node.getAttribute('name')] = node.textContent;
      });
      _strings = map;
      _lang = code;
      if (code === 'en') {
        _enStrings = map;
      } else if (!Object.keys(_enStrings).length) {
        try {
          var enR = await fetch('locales/strings/en.xml');
          if (enR.ok) {
            var enDoc = new DOMParser().parseFromString(await enR.text(), 'application/xml');
            _enStrings = {};
            enDoc.querySelectorAll('string').forEach(function (n) {
              _enStrings[n.getAttribute('name')] = n.textContent;
            });
          }
        } catch (ef) {}
      }
      applyStrings();
      try { localStorage.setItem('frosty_lang', code); } catch (e) {}
    } catch (e) {
      if (code !== 'en') await loadLang('en');
    }
  }

  async function initLang() {
    var saved;
    try { saved = localStorage.getItem('frosty_lang'); } catch (e) {}
    var navFull = (navigator.language || 'en');
    var navShort = navFull.split('-')[0];
    var supported = LANGUAGES.map(function (l) { return l[0]; });
    var detected = supported.find(function (c) { return c === navFull; }) ||
                   supported.find(function (c) { return c.split('-')[0] === navShort; }) ||
                   'en';
    await loadLang(saved || detected);
    if (!saved && detected !== 'en') {
      var match = LANGUAGES.find(function (l) { return l[0] === detected; });
      if (match) showLangConfirm(detected, match[1], match[2]);
    }
  }

  var LANGUAGES = [];

  function showLangConfirm(code, flag, fullName) {
    var HEADERS = {
      fr: 'Langue détectée', de: 'Sprache erkannt', pl: 'Wykryto język',
      it: 'Lingua rilevata', es: 'Idioma detectado', 'pt-BR': 'Idioma detectado',
      tr: 'Dil algılandı', id: 'Bahasa terdeteksi', ru: 'Обнаружен язык',
      uk: 'Виявлено мову', 'zh-CN': '检测到语言', ja: '言語を検出しました', ar: 'تم اكتشاف اللغة'
    };
    var QUESTIONS = {
      fr: 'Voulez-vous utiliser cette langue ?', de: 'Möchten Sie diese Sprache verwenden?',
      pl: 'Chcesz używać tego języka?', it: 'Vuoi usare questa lingua?',
      es: '¿Deseas usar este idioma?', 'pt-BR': 'Deseja usar este idioma?',
      tr: 'Bu dili kullanmak ister misiniz?', id: 'Ingin menggunakan bahasa ini?',
      ru: 'Использовать этот язык?', uk: 'Бажаєте використовувати цю мову?',
      'zh-CN': '是否使用这种语言？', ja: 'この言語を使用しますか？', ar: 'هل تريد استخدام هذه اللغة؟'
    };
    var card = el('div', 'fx-modal-card fx-langconfirm', null,
      el('div', 'fx-lcflag', null, flag) +
      el('div', 'fx-lchead', null, HEADERS[code] || 'Detected language') +
      el('div', 'fx-lcname', null, fullName) +
      el('div', 'fx-lcquestion', null, QUESTIONS[code] || 'Would you like to use this language?') +
      '<div class="fx-lcbtns">' +
        '<button class="fx-btn fx-btn-primary" data-lc="keep">' + flag + ' ' + fullName + '</button>' +
        '<button class="fx-btn" data-lc="en">English</button>' +
      '</div>');
    var backdrop = el('div', 'fx-modal fx-open fx-centered', { id: 'fx-m-langconfirm' }, card);
    document.body.appendChild(backdrop);
    function close() { backdrop.remove(); }
    backdrop.querySelector('[data-lc="keep"]').onclick = function () {
      close();
      try { localStorage.setItem('frosty_lang', code); } catch (e) {}
    };
    backdrop.querySelector('[data-lc="en"]').onclick = function () {
      close();
      loadLang('en');
    };
  }

  // ── dom helpers ──

  function el(tag, cls, attrs, inner) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (inner !== undefined && inner !== null) n.innerHTML = inner;
    return n;
  }

  function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function svg(path, size, stroke) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="' + (stroke ? 'none' : 'currentColor') + '"' +
      (stroke ? ' stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : '') +
      ' aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  var ICO = {
    check: 'M4 12.5L9.5 18L20 6',
    x: 'M6 6l12 12M18 6L6 18',
    back: 'M15 5l-7 7 7 7',
    chev: 'M6 9l6 6 6-6',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    import: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 14-5-5 1.41-1.41L11 13.17V7h2v6.17l2.59-2.58L17 12l-5 5z',
    del: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zm2.46-7.12 1.41-1.41L12 12.59l2.12-2.12 1.41 1.41L13.41 14l2.12 2.12-1.41 1.41L12 15.41l-2.12 2.12-1.41-1.41L10.59 14l-2.13-2.12zM15.5 4l-1-1h-5l-1 1H5v2h14V4z',
    rename: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    bug: 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    gh: 'M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.31 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85V21c0 .27.18.58.69.48A10 10 0 0 0 12 2z'
  };

  // ── ui primitives: toast, loading, log ──

  var toastWrap = null;

  function ensureChrome() {
    if (!document.getElementById('fx-toasts')) {
      toastWrap = el('div', null, { id: 'fx-toasts', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(toastWrap);
      if (window.visualViewport) {
        var vv = window.visualViewport;
        var syncVV = function () {
          var kb = Math.round(window.innerHeight - vv.height - vv.offsetTop);
          var rs = document.documentElement.style;
          rs.setProperty('--fx-kb', (kb > 80 ? kb : 0) + 'px');
          rs.setProperty('--fx-vvtop', Math.max(0, Math.round(vv.offsetTop)) + 'px');
        };
        vv.addEventListener('resize', syncVV);
        vv.addEventListener('scroll', syncVV);
        syncVV();
      }
    }
  }

  function toast(msg, type) {
    ensureChrome();
    var tEl = el('div', 'fx-toast ' + (type || 'info'), { role: 'status' }, esc0(msg));
    var timer = null;
    var gone = false;
    function dismiss() {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      tEl.classList.remove('show');
      setTimeout(function () { tEl.remove(); }, 250);
    }
    toastWrap.appendChild(tEl);
    requestAnimationFrame(function () { tEl.classList.add('show'); });
    timer = setTimeout(dismiss, 2200 + Math.min(Math.max(String(msg).length - 40, 0) * 40, 5000));
    tEl.addEventListener('click', dismiss);
  }

  function esc0(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var loadingEl = null, loadingTxt = null;

  function ensureLoading() {
    ensureChrome();
    if (!loadingEl) {
      loadingEl = el('div', null, { id: 'fx-loading' });
      var card = el('div', 'fx-loadcard', null,
        '<div class="fx-spin"></div><div class="fx-loadtxt" id="fx-loading-txt"></div>');
      loadingEl.appendChild(card);
      document.body.appendChild(loadingEl);
      loadingTxt = loadingEl.querySelector('#fx-loading-txt');
    }
  }
  function restartLoadingAnims() {
    if (!loadingEl || !loadingEl.classList.contains('open')) return;
    loadingEl.classList.add('fx-reset');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        loadingEl.classList.remove('fx-reset');
      });
    });
  }
  function showLoading(txt) {
    ensureLoading();
    loadingTxt.textContent = txt || t('loading_default');
    loadingEl.classList.add('open');
    restartLoadingAnims();
    try { document.dispatchEvent(new CustomEvent('fx-loading-open')); } catch (e) {}
  }
  function updateLoading(txt) { if (loadingTxt) loadingTxt.textContent = txt || ''; }
  function hideLoading() {
    if (loadingEl) loadingEl.classList.remove('open');
    try { document.dispatchEvent(new CustomEvent('fx-loading-close')); } catch (e) {}
  }

  // ── activity log ──

  function log(msg, type) {
    var row = { ts: new Date().toLocaleTimeString(), msg: msg, type: type || 'info' };
    logs.push(row);
    if (logs.length > 300) logs.shift();
    $all('[data-fx-log]').forEach(function (box) {
      box.appendChild(el('div', 'fx-logline ' + row.type, null,
        '<span class="fx-logts">' + row.ts + '</span><span class="fx-logmsg">' + esc0(row.msg) + '</span>'));
      box.scrollTop = box.scrollHeight;
    });
    hooks.log.forEach(function (fn) { fn(row); });
  }
  function logAction(msg, type) { log(msg, type || 'ok'); }

  // ── state loading and render ──

  var effectiveWarned = {};
  var lastEffectiveCheck = 0;
  async function checkEffective() {
    var s = await readState();
    render();
    if (!s || s.status !== 'ok' || !s.applied) return;
    Object.keys(s).forEach(function (k) {
      if (k === 'status' || k === 'applied' || state.prefs[k] === undefined) return;
      var want = state.prefs[k] ? 1 : 0;
      var tag = k + ':' + want;
      if (s[k] !== want && !effectiveWarned[tag]) {
        effectiveWarned[tag] = true;
        log(t('log_not_applied') + ' (' + k + ')', 'warn');
      }
    });
  }
  async function loadPrefs() {
    try {
      var r = await getPrefs();
      state.prefs = r.prefs;
      state.categories = r.categories;
      render();
      if (Date.now() - lastEffectiveCheck > 60000) {
        lastEffectiveCheck = Date.now();
        checkEffective();
      }
    } catch (e) {
      toast(tf('log_load_failed', e.message), 'err');
    }
  }

  function counts() {
    var p = state.prefs || {}, c = state.categories || {};
    var groups = {
      tweaks: ['kernel_tweaks', 'system_props', 'ram_optimizer', 'multitask_enabled', 'blur_disable', 'log_killing', 'kill_tracking'],
      doze: ['custom_app_doze', 'deep_doze', 'battery_saver', 'screen_off_opt'],
      gms: ['telemetry', 'background', 'location', 'connectivity', 'cloud', 'payments', 'wearables', 'games']
    };
    var res = { tweaks: 0, doze: 0, gms: 0, total: 0 };
    groups.tweaks.forEach(function (k) { if (p[k]) res.tweaks++; });
    groups.doze.forEach(function (k) { if (p[k]) res.doze++; });
    groups.gms.forEach(function (k) { if (c[k]) res.gms++; });
    if (p.gms_isolator) res.gms++;
    res.total = res.tweaks + res.doze + res.gms;
    res.size = {
      tweaks: groups.tweaks.length,
      doze: groups.doze.length,
      gms: groups.gms.length + 1
    };
    res.size.total = res.size.tweaks + res.size.doze + res.size.gms;
    res.max = res.size.total;
    return res;
  }

  var PILL_KEYS = {
    tweaks: [['kernel_tweaks', 'pill_kernel'], ['system_props', 'pill_props'], ['ram_optimizer', 'pill_ram'],
             ['multitask_enabled', 'pill_multitask'], ['blur_disable', 'pill_blur'], ['log_killing', 'pill_logs'], ['kill_tracking', 'pill_tracking']],
    doze: [['deep_doze', 'pill_deep_doze'], ['custom_app_doze', 'pill_app_doze'],
           ['battery_saver', 'pill_batt_saver'], ['screen_off_opt', 'pill_screen_off']],
    gms: [['telemetry', 'pill_telemetry'], ['background', 'pill_background'], ['location', 'pill_location'],
          ['connectivity', 'pill_connectivity'], ['cloud', 'pill_cloud'], ['payments', 'pill_payments'],
          ['wearables', 'pill_wearables'], ['games', 'pill_games'], ['gms_isolator', 'pill_gms_isolator']]
  };

  function render() {
    var p = state.prefs || {}, c = state.categories || {};
    var cn = counts();

    document.documentElement.style.setProperty('--fx-kpi', cn.total);
    document.documentElement.style.setProperty('--fx-kpi-pct', (cn.total / cn.max * 100).toFixed(1) + '%');
    document.documentElement.style.setProperty('--fx-kpi-ratio', cn.max ? (cn.total / cn.max).toFixed(3) : '0');

    $all('[data-fx-toggle]').forEach(function (row) {
      var key = row.getAttribute('data-fx-toggle');
      var input = row.querySelector('input');
      if (input) { input.checked = !!p[key]; input.setAttribute('aria-label', tkey(key)); }
    });
    $all('[data-fx-cat]').forEach(function (row) {
      var key = row.getAttribute('data-fx-cat');
      var input = row.querySelector('input');
      if (input) { input.checked = !!c[key]; input.setAttribute('aria-label', tkey(key)); }
    });

    $all('[data-fx-levelsel]').forEach(function (btn) {
      var key = btn.getAttribute('data-fx-levelsel');
      var opts = (ENUM_VALUES[key] || []).map(function (v) { return { v: v, l: t('lvl_' + v) }; });
      var cur = p[key];
      btn.setAttribute('data-opts', JSON.stringify(opts));
      btn.value = cur;
      var vn = btn.querySelector('.fx-sel-val');
      if (vn) vn.textContent = t('lvl_' + cur);
    });

    $all('[data-fx-extra]').forEach(function (box) {
      var parent = box.getAttribute('data-fx-extra');
      box.classList.toggle('fx-open', !!p[parent]);
    });

    var pct = cn.max ? Math.round(cn.total * 100 / cn.max) : 0;
    $all('[data-fx-kpi]').forEach(function (n) { n.textContent = pct + '%'; });
    $all('[data-fx-count]').forEach(function (n) {
      var g = n.getAttribute('data-fx-count');
      n.textContent = tf('status_count', cn[g], cn.size[g]);
    });
    $all('[data-fx-ratio]').forEach(function (n) {
      var g = n.getAttribute('data-fx-ratio');
      n.textContent = cn[g] + '/' + cn.size[g];
    });
    $all('[data-fx-pills]').forEach(function (n) {
      var g = n.getAttribute('data-fx-pills');
      n.innerHTML = PILL_KEYS[g].map(function (item) {
        var src = g === 'gms' && item[0] !== 'gms_isolator' ? c : p;
        return '<span class="fx-pill' + (src[item[0]] ? ' fx-pill-on' : '') + '">' + esc0(t(item[1])) + '</span>';
      }).join('');
    });

    var cp = typeof currentPreset === 'function' ? currentPreset() : null;
    $all('[data-fx-presetsel]').forEach(function (btn) {
      var opts = PRESET_ORDER.map(function (n) {
        return { v: n, l: t('preset_' + n), d: t('preset_' + n + '_desc') };
      });
      btn.setAttribute('data-opts', JSON.stringify(opts));
      btn.value = cp || '';
      var vn = btn.querySelector('.fx-sel-val');
      if (vn) vn.textContent = cp ? t('preset_' + cp) : t('preset_custom');
    });
    $all('[data-fx-hero-count]').forEach(function (n) { n.textContent = tf('status_count', cn.total, cn.max); });
    $all('[data-fx-hero-preset]').forEach(function (n) { n.textContent = tf('hero_preset', cp ? t('preset_' + cp) : t('preset_custom')); });
    $all('[data-fx-hero-state]').forEach(function (n) {
      n.hidden = state.applied === undefined;
      var okState = state.applied !== false;
      n.disabled = okState;
      n.textContent = t(okState ? 'hero_state_ok' : 'hero_state_pending');
      n.classList.toggle('on', okState);
      n.classList.toggle('warn', !okState);
    });

    updatePickerCounts();
    hooks.render.forEach(function (fn) { fn(state); });
  }

  function updatePickerCounts() {
    var map = { wl: wlPkgs, ramwl: ramwlPkgs, cad: cadPkgs, gmsiso: gmsisoSel };
    $all('[data-fx-picker-count]').forEach(function (n) {
      var list = map[n.getAttribute('data-fx-picker-count')];
      if (list) n.textContent = list.length;
    });
  }

  // ── feature core: one table drives toggles, presets, reapply and revert-all ──

  function fname(key) { return tkey(key); }
  function shc(script, args) {
    return 'sh ' + MODDIR + '/scripts/' + script + (args ? ' ' + args : '') + ' 2>/dev/null';
  }
  function need(r) {
    if (!r || r.status === 'error') throw new Error((r && r.message) || t('err_backend'));
    return r;
  }
  function yieldFrame() {
    return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 0); }); });
  }

  async function readState() {
    try {
      var s = await runJSON(shc('frosty.sh', 'feature_state'));
      state.fs = s;
      state.applied = !!s.applied;
      return s;
    } catch (e) { return null; }
  }

  var FEATURE_ORDER = ['kernel_tweaks', 'ram_optimizer', 'multitask_enabled', 'blur_disable', 'system_props',
    'log_killing', 'kill_tracking', 'custom_app_doze', 'deep_doze', 'battery_saver', 'screen_off_opt', 'gms_isolator'];

  var FEATURES = {
    kernel_tweaks: {
      state: 'kernel_tweaks', loadOn: 'loading_applying_kernel', loadOff: 'loading_reverting_kernel',
      on: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'apply_kernel')));
        if (!r.applied) throw new Error(t('err_nothing_applied'));
        return { type: r.failed > 0 ? 'warn' : 'ok', msg: tf('log_kernel_applied', r.applied, r.failed, r.skipped || 0) };
      },
      off: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'revert_kernel')));
        return { type: r.status === 'partial' ? 'warn' : 'ok', msg: tf('log_kernel_restored', r.restored || 0) };
      }
    },
    ram_optimizer: {
      state: 'ram_optimizer', loadOn: 'loading_applying_ram', loadOff: 'loading_reverting_ram',
      on: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'apply_ram')));
        return { type: r.status === 'partial' ? 'warn' : 'ok', msg: t('log_ram_applied') };
      },
      off: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'revert_ram')));
        return { type: r.status === 'partial' ? 'warn' : 'ok', msg: t('log_ram_reverted') };
      }
    },
    multitask_enabled: {
      state: 'multitask_enabled', loadOn: 'loading_applying_mt', loadOff: 'loading_reverting_mt',
      on: async function () {
        var tier = state.prefs.multitask_profile || 'balanced';
        need(await runJSON(shc('frosty.sh', 'apply_multitask ' + tier)));
        return { type: 'ok', msg: tf('log_mt_enabled', tier) };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'revert_multitask')));
        return { type: 'ok', msg: t('log_mt_reverted') };
      }
    },
    blur_disable: {
      state: null, loadOn: 'loading_applying_blur', loadOff: 'loading_applying_blur',
      on: async function () { return FEATURES.blur_disable.run(); },
      off: async function () { return FEATURES.blur_disable.run(); },
      run: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'apply_blur')));
        return { type: 'ok', msg: tf('log_blur_state', t(r.blur === 'enabled' ? 'word_enabled' : 'word_disabled')), reboot: !!r.message };
      }
    },
    system_props: {
      state: null, loadOn: 'loading_applying_sysprops', loadOff: 'loading_disabling_sysprops',
      on: async function () {
        need(await runJSON(shc('frosty.sh', 'apply_sysprops')));
        return { type: 'ok', msg: t('log_sysprops_enabled') };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'apply_sysprops')));
        return { type: 'ok', msg: t('log_sysprops_disabled') };
      }
    },
    log_killing: {
      state: 'log_killing', loadOn: 'loading_killing_logs', loadOff: 'loading_reverting_logs',
      on: async function () {
        var r = need(await runJSON(shc('frosty.sh', 'kill_logs')));
        return { type: 'ok', msg: tf('log_killed_logs', r.killed || 0) };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'revert_logs')));
        return { type: 'ok', msg: t('log_logs_reverted') };
      }
    },
    kill_tracking: {
      state: 'kill_tracking', loadOn: 'loading_applying_tracking', loadOff: 'loading_reverting_tracking',
      on: async function () {
        need(await runJSON(shc('frosty.sh', 'kill_tracking')));
        return { type: 'ok', msg: t('log_tracking_applied') };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'revert_tracking')));
        return { type: 'ok', msg: t('log_tracking_reverted') };
      }
    },
    custom_app_doze: {
      state: null, loadOn: 'loading_applying_cad', loadOff: 'loading_reverting_cad',
      on: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/app_doze.sh apply 2>&1');
        var flag = await run('[ -f "' + MODDIR + '/tmp/cad_needs_reboot" ] && echo 1 || echo 0');
        return { type: 'ok', msg: t('log_cad_applied'), reboot: flag.trim() === '1' };
      },
      off: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/app_doze.sh revert 2>&1');
        return { type: 'ok', msg: t('log_cad_reverted'), reboot: true };
      }
    },
    deep_doze: {
      state: 'deep_doze', loadOn: 'loading_applying_deep_doze', loadOff: 'loading_reverting_deep_doze',
      on: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/deep_doze.sh freeze 2>&1');
        return { type: 'ok', msg: t('log_deep_doze_applied') };
      },
      off: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/deep_doze.sh stock 2>&1');
        return { type: 'ok', msg: t('log_deep_doze_reverted') };
      }
    },
    gms_isolator: {
      state: 'gms_isolator', loadOn: 'loading_applying_gms_isolator', loadOff: 'loading_reverting_gms_isolator',
      on: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/gms_isolator.sh apply 2>&1');
        return { type: 'ok', msg: t('log_gms_isolator_applied') };
      },
      off: async function () {
        await runStrict('sh ' + MODDIR + '/scripts/gms_isolator.sh stock 2>&1');
        return { type: 'ok', msg: t('log_gms_isolator_reverted') };
      }
    },
    battery_saver: {
      state: 'battery_saver', loadOn: 'loading_applying_bss', loadOff: 'loading_reverting_bss',
      on: async function () {
        need(await runJSON(shc('frosty.sh', 'apply_bss')));
        return { type: 'ok', msg: t('log_bss_applied') };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'revert_bss')));
        return { type: 'ok', msg: t('log_bss_reverted') };
      }
    },
    screen_off_opt: {
      state: 'screen_off_opt', loadOn: 'loading_applying_soo', loadOff: 'loading_reverting_soo',
      on: async function () {
        need(await runJSON(shc('frosty.sh', 'apply_soo')));
        return { type: 'ok', msg: t('log_soo_applied') };
      },
      off: async function () {
        need(await runJSON(shc('frosty.sh', 'revert_soo')));
        return { type: 'ok', msg: t('log_soo_reverted') };
      }
    }
  };

  function rowNeedsReboot(key) {
    return !!document.querySelector('[data-fx-toggle="' + key + '"] .reboot-tag');
  }

  // Runs the backend for one feature and checks the result. The saved preference only stays changed when the feature really changed.
  async function applyFeature(key, nv, opts) {
    var f = FEATURES[key];
    var cur = state.prefs[key] ? 1 : 0;
    var res = await setPref(key, nv);
    if (res.status !== 'ok') throw new Error(res.message || t('err_backend'));
    state.prefs[key] = nv;
    try {
      if (!opts || !opts.quiet) updateLoading(t(nv ? f.loadOn : f.loadOff));
      var r = await (nv ? f.on() : f.off());
      var s = await readState();
      if (s && f.state && (s[f.state] ? 1 : 0) !== nv) {
        if (nv) throw new Error(t('err_not_applied'));
        r = { type: 'warn', msg: r.msg + ' (' + t('warn_partial_revert') + ')', reboot: r.reboot };
      }
      if (!r.reboot && rowNeedsReboot(key)) r.reboot = true;
      return r;
    } catch (e) {
      state.prefs[key] = cur;
      try { await setPref(key, cur); } catch (e2) {}
      throw e;
    }
  }

  async function applyCategory(cat, nv) {
    var cur = state.categories[cat] ? 1 : 0;
    var res = await setPref(cat, nv);
    if (res.status !== 'ok') throw new Error(res.message || t('err_backend'));
    try {
      var r = need(await runJSON(shc('frosty.sh', (nv ? 'freeze_category' : 'unfreeze_category') + " '" + esc(cat) + "'")));
      var done = nv ? r.disabled : r.enabled;
      if (!done && r.failed > 0) throw new Error(t('err_nothing_applied'));
      state.categories[cat] = nv;
      return { type: r.failed > 0 ? 'warn' : 'ok', msg: tf(nv ? 'log_cat_frozen' : 'log_cat_restored', tkey(cat), done || 0, r.failed || 0) };
    } catch (e) {
      try { await setPref(cat, cur); } catch (e2) {}
      throw e;
    }
  }

  // One place for the busy flag, loading overlay and error reporting of every user action.
  async function guarded(loadText, fn) {
    if (busy) return false;
    busy = true;
    showLoading(loadText);
    try {
      return await fn();
    } catch (e) {
      var msg = e && e.message ? e.message : t('err_backend');
      toast(msg, 'err');
      log(msg, 'err');
      try { await loadPrefs(); } catch (e2) {}
      return false;
    } finally {
      hideLoading();
      busy = false;
    }
  }

  async function togglePref(key) {
    if (!FEATURES[key] && key !== 'deep_doze_always') return;
    var nv = state.prefs[key] ? 0 : 1;
    if (key === 'deep_doze_always') return toggleAlways(nv);
    await guarded((nv ? t('loading_enabling') : t('loading_disabling')) + ' ' + fname(key) + '...', async function () {
      var r;
      try { r = await applyFeature(key, nv); }
      catch (e) { throw new Error(tf('err_feature_failed', fname(key), e.message)); }
      logAction(r.msg, r.type);
      if (r.reboot) log(t('log_reboot_effect'), 'warn');
      toast(fname(key) + ' ' + t(nv ? 'toast_on' : 'toast_off'), r.type === 'warn' ? 'warn' : 'ok');
      render();
    });
  }

  async function toggleAlways(nv) {
    var cur = state.prefs.deep_doze_always ? 1 : 0;
    await guarded(t('loading_reapplying_deep'), async function () {
      var res = await setPref('deep_doze_always', nv);
      if (res.status !== 'ok') throw new Error(res.message || t('err_backend'));
      state.prefs.deep_doze_always = nv;
      try {
        if (state.prefs.deep_doze) await runStrict('sh ' + MODDIR + '/scripts/deep_doze.sh freeze 2>&1');
      } catch (e) {
        state.prefs.deep_doze_always = cur;
        try { await setPref('deep_doze_always', cur); } catch (e2) {}
        throw new Error(tf('err_feature_failed', fname('deep_doze_always'), e.message));
      }
      logAction(tf('log_deep_doze_always', t(nv ? 'word_enabled' : 'word_disabled')), 'ok');
      render();
    });
  }

  async function toggleCategory(cat) {
    var nv = state.categories[cat] ? 0 : 1;
    await guarded((nv ? t('loading_freezing') : t('loading_unfreezing')) + ' ' + fname(cat) + '...', async function () {
      var r;
      try { r = await applyCategory(cat, nv); }
      catch (e) { throw new Error(tf('err_feature_failed', fname(cat), e.message)); }
      logAction(r.msg, r.type);
      toast(fname(cat) + ' ' + t(nv ? 'toast_cat_frozen' : 'toast_cat_restored'), r.type === 'warn' ? 'warn' : 'ok');
      render();
    });
  }

  async function toggleAllCategories(targetOn) {
    if (busy) return;
    var c = state.categories || {};
    var pending = Object.keys(CAT_MAP).filter(function (cat) { return !!c[cat] !== targetOn; });
    if (pending.length === 0) {
      toast(t(targetOn ? 'toast_cats_already_on' : 'toast_cats_already_off'), 'info');
      return;
    }
    await guarded(t(targetOn ? 'loading_enabling_all_cats' : 'loading_disabling_all_cats'), async function () {
      var okCount = 0, failed = [];
      for (var i = 0; i < pending.length; i++) {
        updateLoading(tf('loading_cat_progress', fname(pending[i]), i + 1, pending.length));
        try {
          var r = await applyCategory(pending[i], targetOn ? 1 : 0);
          if (r.type === 'warn') log(r.msg, 'warn');
          okCount++;
        } catch (e) {
          failed.push(fname(pending[i]));
          log(tf('err_feature_failed', fname(pending[i]), e.message), 'err');
        }
      }
      logAction(tf(targetOn ? 'log_cats_all_enabled' : 'log_cats_all_disabled', okCount, failed.length), failed.length ? 'warn' : 'ok');
      toast(failed.length ? tf('err_some_failed', failed.join(', ')) : tf(targetOn ? 'toast_cats_enabled_n' : 'toast_cats_disabled_n', okCount), failed.length ? 'warn' : 'ok');
      render();
    });
  }

  // A level change re-applies its feature when it is on, and goes back to the old level if that fails.
  async function setLevel(prefKey, level, featKey, logKey) {
    if (busy || state.prefs[prefKey] === level) return;
    var prev = state.prefs[prefKey];
    await guarded(t('loading_setting_level'), async function () {
      var res = await setPref(prefKey, level);
      if (res.status !== 'ok') throw new Error(res.message || t('err_backend'));
      state.prefs[prefKey] = level;
      try {
        if (state.prefs[featKey]) {
          updateLoading(t(FEATURES[featKey].loadOn));
          var r = await FEATURES[featKey].on();
          var s = await readState();
          if (s && FEATURES[featKey].state && !s[FEATURES[featKey].state]) throw new Error(t('err_not_applied'));
          logAction(r.msg, r.type);
        }
      } catch (e) {
        state.prefs[prefKey] = prev;
        try { await setPref(prefKey, prev); } catch (e2) {}
        throw new Error(tf('err_feature_failed', fname(featKey), e.message));
      }
      logAction(tf(logKey, level), 'info');
      render();
    });
  }
  function setDozeLevel(level) { return setLevel('deep_doze_level', level, 'deep_doze', 'log_deep_doze_level'); }
  function setGmsIsoLevel(level) { return setLevel('gms_isolator_level', level, 'gms_isolator', 'log_gms_isolator_level'); }
  function setRamLevel(level) { return setLevel('ram_optimizer_level', level, 'ram_optimizer', 'log_ram_opt_level'); }
  function setMultitaskProfile(tier) { return setLevel('multitask_profile', tier, 'multitask_enabled', 'log_multitask_profile'); }

  // ── confirmation sheet ──

  function confirmSheet(opts) {
    ensureChrome();
    return new Promise(function (resolve) {
      var id = 'fx-m-confirm';
      var old = document.getElementById(id);
      if (old) { modalStack.splice(modalStack.indexOf(old), 1); old.remove(); }
      var wrap = el('div', 'fx-modal fx-centered', { id: id });
      var card = el('div', 'fx-modal-card', { role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': id + '-title' });
      card.appendChild(el('div', 'fx-modal-head', null, '<h3 id="' + id + '-title"></h3>'));
      card.querySelector('h3').textContent = opts.title;
      var body = el('div', 'fx-modal-body');
      if (opts.text) body.appendChild(el('p', 'fx-confirm-text', null, ''));
      if (opts.text) body.firstChild.textContent = opts.text;
      if (opts.node) body.appendChild(opts.node);
      var actions = el('div', 'fx-modalactions');
      var cancel = el('button', 'fx-btn', { type: 'button' });
      cancel.textContent = t('btn_cancel');
      var ok = el('button', 'fx-btn ' + (opts.danger ? 'fx-btn-danger' : 'fx-btn-primary'), { type: 'button' });
      ok.textContent = opts.okLabel || t('btn_ok');
      actions.appendChild(cancel);
      actions.appendChild(ok);
      body.appendChild(actions);
      card.appendChild(body);
      wrap.appendChild(card);
      wrap.dataset.fxDynamic = '1';
      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        closeModal(wrap);
        resolve(v);
      }
      cancel.addEventListener('click', function () { finish(false); });
      ok.addEventListener('click', function () { finish(true); });
      wrap.addEventListener('click', function (e) { if (e.target === wrap) finish(false); });
      document.body.appendChild(wrap);
      openModal(wrap);
      ok.focus();
    });
  }

  // ── presets ──

  var LEVEL_OF = { multitask_enabled: 'multitask_profile', ram_optimizer: 'ram_optimizer_level', deep_doze: 'deep_doze_level' };
  var PRESET_FEATURES = ['kill_tracking', 'system_props', 'multitask_enabled', 'kernel_tweaks', 'ram_optimizer', 'deep_doze', 'log_killing', 'blur_disable'];
  var PRESET_CATS = ['telemetry', 'background'];
  var PRESET_ORDER = ['stock', 'safe', 'moderate', 'extreme'];
  var PRESETS = {
    safe: {
      on: ['kill_tracking', 'system_props', 'multitask_enabled'],
      levels: { multitask_profile: 'balanced' },
      cats: ['telemetry']
    },
    moderate: {
      on: ['kill_tracking', 'system_props', 'multitask_enabled', 'kernel_tweaks', 'ram_optimizer', 'deep_doze'],
      levels: { multitask_profile: 'balanced', ram_optimizer_level: 'moderate', deep_doze_level: 'moderate' },
      cats: ['telemetry', 'background']
    },
    extreme: {
      on: ['kill_tracking', 'system_props', 'multitask_enabled', 'kernel_tweaks', 'ram_optimizer', 'deep_doze', 'log_killing', 'blur_disable'],
      levels: { multitask_profile: 'powersaving', ram_optimizer_level: 'maximum', deep_doze_level: 'maximum' },
      cats: ['telemetry', 'background']
    }
  };

  function planPreset(name) {
    var p = PRESETS[name], steps = [];
    PRESET_FEATURES.forEach(function (key) {
      var want = p.on.indexOf(key) !== -1, has = !!state.prefs[key];
      var lk = LEVEL_OF[key], wantLv = lk && want ? p.levels[lk] : null;
      if (want && !has) steps.push({ kind: 'on', key: key, levelKey: lk, level: wantLv });
      else if (!want && has) steps.push({ kind: 'off', key: key });
      else if (want && has && wantLv && state.prefs[lk] !== wantLv) steps.push({ kind: 'level', key: key, levelKey: lk, level: wantLv });
    });
    PRESET_CATS.forEach(function (cat) {
      var want = p.cats.indexOf(cat) !== -1, has = !!state.categories[cat];
      if (want !== has) steps.push({ kind: want ? 'cat_on' : 'cat_off', key: cat });
    });
    return steps;
  }

  function currentPreset() {
    if (counts().total === 0) return 'stock';
    for (var i = 1; i < PRESET_ORDER.length; i++) {
      if (planPreset(PRESET_ORDER[i]).length === 0) return PRESET_ORDER[i];
    }
    return null;
  }

  var STEP_RANK = { off: 0, cat_off: 1, level: 2, on: 3, cat_on: 4 };
  function sortSteps(steps) {
    return steps.slice().sort(function (a, b) {
      var d = STEP_RANK[a.kind] - STEP_RANK[b.kind];
      return d !== 0 ? d : FEATURE_ORDER.indexOf(a.key) - FEATURE_ORDER.indexOf(b.key);
    });
  }

  async function runStep(st) {
    if (st.kind === 'off') return applyFeature(st.key, 0, { quiet: true });
    if (st.kind === 'cat_on') return applyCategory(st.key, 1);
    if (st.kind === 'cat_off') return applyCategory(st.key, 0);
    if (st.kind === 'on' && !st.levelKey) return applyFeature(st.key, 1, { quiet: true });
    var prev = state.prefs[st.levelKey];
    var res = await setPref(st.levelKey, st.level);
    if (res.status !== 'ok') throw new Error(res.message || t('err_backend'));
    state.prefs[st.levelKey] = st.level;
    try {
      if (st.kind === 'on') return await applyFeature(st.key, 1, { quiet: true });
      var r = await FEATURES[st.key].on();
      var s = await readState();
      if (s && FEATURES[st.key].state && !s[FEATURES[st.key].state]) throw new Error(t('err_not_applied'));
      return r;
    } catch (e) {
      state.prefs[st.levelKey] = prev;
      try { await setPref(st.levelKey, prev); } catch (e2) {}
      throw e;
    }
  }

  function stepLabel(st) {
    if (st.kind === 'level') return fname(st.key) + ': ' + t('lvl_' + st.level);
    if (st.kind === 'on' && st.level) return fname(st.key) + ' (' + t('lvl_' + st.level) + ')';
    return fname(st.key);
  }

  function planNode(steps) {
    var box = el('div', 'fx-plan');
    [['on', 'preset_turn_on'], ['cat_on', 'preset_turn_on'], ['off', 'preset_turn_off'], ['cat_off', 'preset_turn_off'], ['level', 'preset_change']].forEach(function (g) {
      var list = steps.filter(function (s) { return s.kind === g[0]; });
      if (!list.length) return;
      var head = box.querySelector('[data-plan="' + g[1] + '"]');
      if (!head) {
        head = el('div', 'fx-plan-group', { 'data-plan': g[1] });
        head.appendChild(el('div', 'fx-sectionhead'));
        head.firstChild.textContent = t(g[1]);
        head.appendChild(el('div', 'chip-row'));
        box.appendChild(head);
      }
      list.forEach(function (s) {
        var chip = el('span', 'chip' + (g[0] === 'off' || g[0] === 'cat_off' ? '' : ' on'));
        chip.textContent = stepLabel(s);
        head.querySelector('.chip-row').appendChild(chip);
      });
    });
    var needsReboot = steps.some(function (s) { return (s.kind === 'on' || s.kind === 'off') && rowNeedsReboot(s.key); });
    if (needsReboot) {
      var note = el('p', 'fx-plan-note');
      note.textContent = t('reboot_req');
      box.appendChild(note);
    }
    return box;
  }

  async function applyPreset(name) {
    if (busy) return;
    if (name === 'stock') {
      if (counts().total === 0) { toast(t('preset_same'), 'info'); return; }
      return applyStock();
    }
    if (!PRESETS[name]) return;
    var steps = planPreset(name);
    if (!steps.length) { toast(t('preset_same'), 'info'); return; }
    var pname = t('preset_' + name);
    var ok = await confirmSheet({ title: tf('preset_confirm_title', pname), node: planNode(steps), okLabel: t('preset_apply') });
    if (!ok) return;
    steps = sortSteps(steps);
    await guarded(tf('log_preset_start', pname), async function () {
      logAction(tf('log_preset_start', pname), 'info');
      var okCount = 0, failed = [], reboot = false;
      for (var i = 0; i < steps.length; i++) {
        updateLoading('[' + (i + 1) + '/' + steps.length + '] ' + stepLabel(steps[i]));
        await yieldFrame();
        try {
          var r = await runStep(steps[i]);
          logAction(r.msg, r.type);
          if (r.reboot) reboot = true;
          okCount++;
        } catch (e) {
          failed.push(fname(steps[i].key));
          log(tf('err_feature_failed', fname(steps[i].key), e.message), 'err');
        }
      }
      if (reboot) log(t('log_reboot_effect'), 'warn');
      if (failed.length) {
        logAction(tf('preset_done_partial', pname, okCount, steps.length), 'warn');
        toast(tf('preset_done_partial', pname, okCount, steps.length) + ': ' + failed.join(', '), 'warn');
      } else {
        logAction(tf('preset_done', pname), 'ok');
        toast(tf('preset_done', pname), 'ok');
      }
      await readState();
      render();
    });
  }

  // ── revert all / reapply ──

  async function applyStock() {
    if (busy) return;
    var ok = await confirmSheet({ title: t('confirm_revert_title'), text: t('confirm_revert_text'), okLabel: t('confirm_revert_btn'), danger: true });
    if (!ok) return;
    await guarded(t('loading_reverting_all'), async function () {
      logAction(t('log_reverting_all'), 'info');
      var failed = [];
      var keys = FEATURE_ORDER.slice().reverse().filter(function (k) { return state.prefs[k]; });
      for (var i = 0; i < keys.length; i++) {
        updateLoading('[' + (i + 1) + '/' + keys.length + '] ' + fname(keys[i]));
        await yieldFrame();
        try {
          var r = await applyFeature(keys[i], 0, { quiet: true });
          logAction(r.msg, r.type);
        } catch (e) {
          failed.push(fname(keys[i]));
          log(tf('err_feature_failed', fname(keys[i]), e.message), 'err');
        }
      }
      var cats = Object.keys(CAT_MAP).filter(function (c) { return state.categories[c]; });
      for (var j = 0; j < cats.length; j++) {
        try { var rc = await applyCategory(cats[j], 0); logAction(rc.msg, rc.type); }
        catch (e2) { failed.push(fname(cats[j])); log(tf('err_feature_failed', fname(cats[j]), e2.message), 'err'); }
      }
      if (!failed.length) {
        var raw = await run(shc('frosty.sh', 'stock').replace(' 2>/dev/null', ' 2>&1'));
        var m = raw.match(/Re-enabled:\s*(\d+)[\s\S]*?Failed:\s*(\d+)/);
        if (m) logAction(tf('log_gms_restored', parseInt(m[1], 10), parseInt(m[2], 10)), parseInt(m[2], 10) > 0 ? 'warn' : 'ok');
      }
      await readState();
      if (failed.length) toast(tf('err_some_failed', failed.join(', ')), 'warn');
      else toast(t('toast_stocked'), 'ok');
      render();
    });
  }

  async function reapply() {
    if (busy) return;
    if (counts().total === 0) { toast(t('toast_nothing_to_apply'), 'info'); return; }
    await guarded(t('loading_reapplying'), async function () {
      logAction(t('log_reapply_start'), 'info');
      var failed = [];
      var keys = FEATURE_ORDER.filter(function (k) { return state.prefs[k]; });
      var cats = Object.keys(CAT_MAP).filter(function (c) { return state.categories[c]; });
      var total = keys.length + (cats.length ? 1 : 0), n = 0;
      for (var i = 0; i < keys.length; i++) {
        var f = FEATURES[keys[i]];
        n++;
        updateLoading('[' + n + '/' + total + '] ' + t(f.loadOn));
        await yieldFrame();
        try {
          var r = await f.on();
          var s = await readState();
          if (s && f.state && !s[f.state]) throw new Error(t('err_not_applied'));
          logAction(r.msg, r.type);
        } catch (e) {
          failed.push(fname(keys[i]));
          log(tf('err_feature_failed', fname(keys[i]), e.message), 'err');
        }
      }
      if (cats.length) {
        updateLoading('[' + (++n) + '/' + total + '] ' + t('loading_freezing_services'));
        await yieldFrame();
        try {
          var raw = await runStrict(shc('frosty.sh', 'freeze').replace(' 2>/dev/null', ' 2>&1'));
          var m = raw.match(/Disabled:\s*(\d+)[\s\S]*?Re-enabled:\s*(\d+)[\s\S]*?Failed:\s*(\d+)/);
          var nf = m ? parseInt(m[3], 10) : 0;
          logAction(tf('log_gms_frozen', m ? parseInt(m[1], 10) : 0, m ? parseInt(m[2], 10) : 0, nf), nf > 0 ? 'warn' : 'ok');
        } catch (e3) {
          failed.push(t('sec_gms'));
          log(tf('err_feature_failed', t('sec_gms'), e3.message), 'err');
        }
      }
      if (!failed.length) {
        try { await runStrict('mkdir -p "' + MODDIR + '/tmp" && : > "' + MODDIR + '/tmp/applied"'); } catch (e4) {}
        toast(t('toast_reapplied'), 'ok');
      } else {
        toast(tf('err_some_failed', failed.join(', ')), 'warn');
      }
      await readState();
      render();
    });
  }

  // Features and categories switched off by an import are reverted so the device matches the saved settings.
  async function revertDisabled(before) {
    var failed = [];
    var keys = FEATURE_ORDER.slice().reverse().filter(function (k) { return before.prefs[k] && !state.prefs[k]; });
    for (var i = 0; i < keys.length; i++) {
      try {
        var r = await FEATURES[keys[i]].off();
        logAction(r.msg, r.type);
      } catch (e) {
        failed.push(fname(keys[i]));
        log(tf('err_feature_failed', fname(keys[i]), e.message), 'err');
      }
    }
    var cats = Object.keys(CAT_MAP).filter(function (c) { return before.cats[c] && !state.categories[c]; });
    for (var j = 0; j < cats.length; j++) {
      try {
        var rc = need(await runJSON(shc('frosty.sh', "unfreeze_category '" + esc(cats[j]) + "'")));
        logAction(tf('log_cat_restored', tkey(cats[j]), rc.enabled || 0, rc.failed || 0), rc.failed > 0 ? 'warn' : 'ok');
      } catch (e2) {
        failed.push(fname(cats[j]));
        log(tf('err_feature_failed', fname(cats[j]), e2.message), 'err');
      }
    }
    return failed;
  }

  // ── modal system with history ──

  function anyModalOpen() {
    return modalStack.length > 0;
  }

  function openModal(node, opts) {
    ensureChrome();
    opts = opts || {};
    if (!node.parentNode) { document.body.appendChild(node); applyStrings(); updatePickerCounts(); }
    node.style.zIndex = String(5000 + modalStack.length + 1);
    node.classList.remove('fx-closing');
    node.classList.add('fx-open');
    modalStack.push(node);
    if (!opts.quiet) {
      try { history.pushState({ fxModal: true }, ''); historyPushCount++; } catch (e) {}
    }
  }

  function closeModal(node) {
    var i = modalStack.indexOf(node);
    if (i !== -1) modalStack.splice(i, 1);
    var animate = !node.classList.contains('fx-centered') && document.documentElement.getAttribute('data-anim') !== 'off';
    function finish() {
      if (modalStack.indexOf(node) !== -1) return;
      node.classList.remove('fx-open', 'fx-closing');
      node.style.zIndex = '';
      if (node.dataset.fxDynamic === '1') node.remove();
    }
    if (animate && node.classList.contains('fx-open')) {
      node.classList.add('fx-closing');
      setTimeout(finish, 240);
    } else {
      setTimeout(finish, 30);
    }
  }

  function closeTopModal() {
    if (!modalStack.length) return false;
    var top = modalStack[modalStack.length - 1];
    var closer = top.querySelector('[data-fx-modal-close]');
    if (closer && !top.dataset.fxDynamic) closer.click();
    else closeModal(top);
    return true;
  }

  // ── compact choice list ──

  var openPop = null;

  function closePop() {
    if (!openPop) return;
    var p = openPop;
    openPop = null;
    if (window.FrostyGlass) window.FrostyGlass.detach(p.pop);
    p.scrim.remove();
    p.pop.remove();
    p.anchor.setAttribute('aria-expanded', 'false');
  }

  function positionPop(pop, anchor) {
    var r = anchor.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var rtl = document.documentElement.getAttribute('dir') === 'rtl';
    pop.style.minWidth = Math.min(r.width, vw - 16) + 'px';
    var room = vh - r.bottom - 14, above = r.top - 14;
    var down = pop.offsetHeight <= room || room >= above;
    pop.style.maxHeight = Math.max(120, Math.min(down ? room : above, vh * 0.62)) + 'px';
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(Math.max(8, rtl ? r.left : r.right - w), vw - w - 8);
    pop.style.left = left + 'px';
    pop.style.top = Math.min(Math.max(8, down ? r.bottom + 6 : r.top - h - 6), vh - h - 8) + 'px';
    pop.style.setProperty('--ox', Math.round(r.left + r.width / 2 - left) + 'px');
    pop.style.setProperty('--oy', down ? '0' : '100%');
  }

  function openChoice(anchor, options, current, onPick) {
    closePop();
    var pop = el('div', 'fx-pop lg', { role: 'listbox' });
    options.forEach(function (o) {
      var on = String(o.v) === String(current);
      var item = el('button', 'fx-pop-item' + (on ? ' on' : ''), { type: 'button', role: 'option', 'aria-selected': on ? 'true' : 'false' },
        '<span class="fx-pop-txt"><span class="fx-pop-name">' + esc0(o.l) + '</span>' +
        (o.d ? '<span class="fx-pop-desc">' + esc0(o.d) + '</span>' : '') + '</span>' +
        '<span class="fx-pop-chk">' + (on ? svg(ICO.check, 16, true) : '') + '</span>');
      item.addEventListener('click', function () { closePop(); onPick(o.v); });
      pop.appendChild(item);
    });
    var scrim = el('div', 'fx-pop-scrim');
    scrim.addEventListener('click', closePop);
    document.body.appendChild(scrim);
    document.body.appendChild(pop);
    anchor.setAttribute('aria-expanded', 'true');
    openPop = { pop: pop, scrim: scrim, anchor: anchor };
    positionPop(pop, anchor);
    if (window.FrostyGlass) window.FrostyGlass.attach(pop, { bevel: 16 });
  }

  function selButton(o) {
    var cur = null;
    o.options.forEach(function (x) { if (String(x.v) === String(o.value)) cur = x; });
    return '<button type="button" class="fx-sel' + (o.compact ? ' fx-sel-c' : '') + '" data-fx-choice value="' + esc0(String(o.value)) +
      '" data-opts="' + esc0(JSON.stringify(o.options)) + '"' + (o.attrs || '') + ' aria-haspopup="listbox" aria-expanded="false">' +
      (o.name ? '<span class="fx-sel-name">' + esc0(o.name) + '</span>' : '') +
      '<span class="fx-sel-val">' + esc0(cur ? cur.l : String(o.value)) + '</span>' +
      '<span class="fx-sel-chev">' + svg(ICO.chev, 16, true) + '</span></button>';
  }

  function chooseFor(btn) {
    var opts;
    try { opts = JSON.parse(btn.getAttribute('data-opts') || '[]'); } catch (err) { return; }
    openChoice(btn, opts, btn.value, function (v) {
      btn.value = String(v);
      var hit = opts.filter(function (o) { return String(o.v) === String(v); })[0];
      var vn = btn.querySelector('.fx-sel-val');
      if (vn && hit) vn.textContent = hit.l;
      btn.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  function pickLevel(key, v) {
    var run = key === 'deep_doze_level' ? setDozeLevel :
              key === 'gms_isolator_level' ? setGmsIsoLevel :
              key === 'ram_optimizer_level' ? setRamLevel :
              key === 'multitask_profile' ? setMultitaskProfile : null;
    if (run) Promise.resolve(run(v)).then(function () { render(); });
  }

  function modalShell(id, titleKey, bodyNode, opts) {
    opts = opts || {};
    var wrap = el('div', 'fx-modal' + (opts.centered ? ' fx-centered' : ''), { id: id });
    var card = el('div', 'fx-modal-card', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + '-title' });
    var head = el('div', 'fx-modal-head', null,
      '<h3 id="' + id + '-title" data-i18n="' + titleKey + '">' + esc0(t(titleKey)) + '</h3>' +
      '<button class="fx-x" data-fx-modal-close data-i18n-aria="close" aria-label="' + esc0(t('close')) + '">' + svg(ICO.back, 20, true) + '</button>');
    card.appendChild(head);
    var body = el('div', 'fx-modal-body');
    if (bodyNode) body.appendChild(bodyNode);
    card.appendChild(body);
    wrap.appendChild(card);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap && !opts.locked) closeModal(wrap);
    });
    return wrap;
  }

  // ── app picker component (wl / ramwl / cad) ──

  var wlPkgs = [], ramwlPkgs = [], cadPkgs = [], gmsisoSel = [], gmsisoCands = [];
  var allApps = null;

  var CAD_BLOCKED = {
    android: 1, 'com.android.systemui': 1, 'com.android.phone': 1,
    'com.android.settings': 1, 'com.android.shell': 1,
    'com.android.bluetooth': 1, 'com.android.nfc': 1
  };

  function pkgApi(method, arg) {
    if (typeof ksu === 'undefined') return null;
    var out = null;
    try {
      if (typeof ksu.pm === 'function') out = JSON.parse(ksu.pm()[method](arg));
    } catch (e) { out = null; }
    if (out && out.length) return out;
    try {
      if (typeof ksu[method] === 'function') out = JSON.parse(ksu[method](arg));
    } catch (e2) { out = null; }
    return out;
  }

  function resolvePkgInfo(pkgs) {
    var infoMap = {};
    if (demo || typeof ksu === 'undefined') return infoMap;
    var CHUNK = 40;
    for (var c = 0; c < pkgs.length; c += CHUNK) {
      var infos = pkgApi('getPackagesInfo', JSON.stringify(pkgs.slice(c, c + CHUNK))) || [];
      for (var k = 0; k < infos.length; k++) {
        if (infos[k].appLabel) infoMap[infos[k].packageName] = infos[k].appLabel;
      }
    }
    return infoMap;
  }

  async function loadAllApps() {
    if (allApps) return allApps;
    var list = [];
    if (!demo) {
      try {
        var userPkgs = pkgApi('listPackages', 'user') || [];
        var sysPkgs = pkgApi('listPackages', 'system') || [];
        var seen = {};
        function add(arr, sys) {
          for (var i = 0; i < arr.length; i++) {
            if (!seen[arr[i]]) { seen[arr[i]] = 1; list.push({ pkg: arr[i], system: sys }); }
          }
        }
        add(userPkgs, false);
        add(sysPkgs, true);
      } catch (e) { list = []; }
    }
    if (demo) {
      list = DEMO_PKGS.map(function (p, i) {
        return { pkg: p, system: i === 0 || p.indexOf('com.android.') === 0, label: null };
      });
    }
    if (!list.length) {
      try {
        var raw = await run('pm list packages 2>/dev/null | cut -d: -f2 | sort');
        list = raw.split('\n').filter(function (l) { return l.trim(); }).map(function (p) {
          return { pkg: p.trim(), system: false };
        });
      } catch (e2) { list = []; }
    }
    var infoMap = resolvePkgInfo(list.map(function (a) { return a.pkg; }));
    allApps = list.map(function (a) {
      return { pkg: a.pkg, label: infoMap[a.pkg] || a.pkg, system: a.system };
    }).filter(function (a) { return a.pkg; });
    allApps.sort(function (a, b) { return a.label.toLowerCase().localeCompare(b.label.toLowerCase()); });
    return allApps;
  }

  function makePicker(cfg) {
    var wrap = el('div', 'fx-modal', { id: 'fx-m-' + cfg.id, 'data-fx-dynamic': '0' });
    var card = el('div', 'fx-modal-card fx-picker-card');
    var head = el('div', 'fx-modal-head', null,
      '<h3 data-i18n="' + cfg.titleKey + '">' + esc0(t(cfg.titleKey)) + '</h3>' +
      '<button class="fx-x" data-fx-modal-close data-i18n-aria="close" aria-label="' + esc0(t('close')) + '">' + svg(ICO.back, 20, true) + '</button>');
    var body = el('div', 'fx-modal-body fx-picker');

    var notice = el('div', 'fx-notice', null, svg(ICO.info, 15) + '<span data-i18n="' + cfg.noticeKey + '">' + esc0(t(cfg.noticeKey)) + '</span>');
    var controls = el('div', 'fx-picker-controls');
    var search = el('input', 'fx-search', { type: 'text', placeholder: t('wl_search') });
    search.setAttribute('data-i18n-ph', cfg.searchKey || 'wl_search');
    controls.appendChild(search);
    if (cfg.sysToggle) {
      var sysLabel = el('label', 'fx-syscheck', null,
        '<span data-i18n="wl_system">' + esc0(t('wl_system')) + '</span>' +
        '<span class="fx-switch fx-switch-s"><input type="checkbox" class="fx-sysin"><span class="fx-swtrack"><span class="fx-swknob"></span></span></span>');
      controls.appendChild(sysLabel);
    }
    var listEl = el('div', 'fx-applist');
    body.appendChild(notice);
    body.appendChild(controls);
    body.appendChild(listEl);
    card.appendChild(head);
    card.appendChild(body);
    var applyBtn = null;
    if (cfg.batch) {
      applyBtn = el('button', 'fx-btn fx-btn-primary', { type: 'button' }, esc0(t('cad_apply')));
      applyBtn.disabled = true;
      card.appendChild(el('div', 'fx-modalactions')).appendChild(applyBtn);
    }
    wrap.appendChild(card);

    var filtered = [], rendered = 0, searchTimer = null;
    var selected = cfg.batch ? cfg.getSelected().slice() : cfg.getSelected();
    var base = selected.slice();

    function pendingChanges() {
      return {
        added: selected.filter(function (p) { return base.indexOf(p) === -1; }),
        removed: base.filter(function (p) { return selected.indexOf(p) === -1; })
      };
    }

    function refreshApply() {
      if (!applyBtn) return;
      var d = pendingChanges();
      var n = d.added.length + d.removed.length;
      applyBtn.textContent = n ? tf('cad_apply_n', n) : t('cad_apply');
      applyBtn.disabled = !n;
    }

    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var d = pendingChanges();
        if (!d.added.length && !d.removed.length) return;
        cfg.commit(d.added, d.removed).then(function (ok) {
          if (!ok) return;
          setInPlace(cfg.getSelected(), selected);
          updatePickerCounts();
          closeModal(wrap);
        });
      });
    }
    var iconObserver = null;

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) { closeModal(wrap); }
      var row = e.target.closest ? e.target.closest('.fx-approw') : null;
      if (row && !row.classList.contains('fx-blocked')) {
        var pkg = row.dataset.pkg;
        var on = selected.indexOf(pkg) === -1;
        row.classList.toggle('fx-checked', on);
        row.setAttribute('aria-checked', on ? 'true' : 'false');
        if (cfg.batch) {
          if (on) selected.push(pkg);
          else selected.splice(selected.indexOf(pkg), 1);
          refreshApply();
          return;
        }
        cfg.toggle(pkg, on).then(function (ok) {
          if (ok) {
            var at = selected.indexOf(pkg);
            if (on && at === -1) selected.push(pkg);
            else if (!on && at !== -1) selected.splice(at, 1);
            updatePickerCounts();
          } else {
            row.classList.toggle('fx-checked', !on);
          }
        });
      }
    });

    wrap.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('fx-approw')) {
        e.preventDefault();
        e.target.click();
      }
    });

    search.addEventListener('input', function () {
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { applyFilter(); render(true); }, 150);
    });
    search.addEventListener('focus', function () { wrap.classList.add('fx-sfocus'); });
    search.addEventListener('blur', function () { wrap.classList.remove('fx-sfocus'); });
    if (cfg.sysToggle) {
      wrap.querySelector('.fx-sysin').addEventListener('change', function () {
        applyFilter();
        render(true);
      });
    }

    function applyFilter() {
      var q = search.value.toLowerCase();
      var showSys = cfg.sysToggle ? wrap.querySelector('.fx-sysin').checked : false;
      var src = cfg.listScope === 'scan'
        ? (cfg.candidates ? cfg.candidates() : scanCache).concat(selected.filter(function (p) { return (cfg.candidates ? cfg.candidates() : scanCache).indexOf(p) === -1; }))
        : (allApps || []);
      filtered = src.filter(function (a) {
        if (cfg.listScope === 'scan') return !q || a.toLowerCase().indexOf(q) !== -1;
        if (!showSys && a.system) return false;
        if (q) return a.label.toLowerCase().indexOf(q) !== -1 || a.pkg.toLowerCase().indexOf(q) !== -1;
        return true;
      });
      var checked = [], unchecked = [];
      filtered.forEach(function (a) {
        if (selected.indexOf(cfg.listScope === 'scan' ? a : a.pkg) !== -1) checked.push(a);
        else unchecked.push(a);
      });
      filtered = checked.concat(unchecked);
    }

    function monogram(pkg) {
      var parts = pkg.replace(/\./g, ' ').split(' ');
      var s = '';
      for (var i = 0; i < parts.length && s.length < 2; i++) {
        if (parts[i]) s += parts[i][0].toUpperCase();
      }
      return s || '?';
    }

    function render(reset) {
      if (reset) { rendered = 0; listEl.innerHTML = ''; listEl.scrollTop = 0; }
      if (!filtered.length) {
        listEl.innerHTML = '<div class="fx-emptystate">' + esc0(t(cfg.emptyKey || 'wl_empty')) + '</div>';
        return;
      }
      var end = Math.min(rendered + 40, filtered.length);
      var frag = document.createDocumentFragment();
      for (var i = rendered; i < end; i++) {
        var pkg, label, isSel, blocked = false, known = null;
        if (cfg.listScope === 'scan') {
          pkg = filtered[i];
          known = (allApps || []).find(function (a) { return a.pkg === pkg; });
          label = known ? known.label : pkg;
          isSel = selected.indexOf(pkg) !== -1;
          blocked = !!CAD_BLOCKED[pkg];
        } else {
          pkg = filtered[i].pkg;
          label = filtered[i].label;
          isSel = selected.indexOf(pkg) !== -1;
        }
        var useMono = cfg.listScope === 'scan' && !known;
        var row = el('div', 'fx-approw' + (isSel ? ' fx-checked' : '') + (blocked ? ' fx-blocked' : ''), { 'data-pkg': pkg, role: 'checkbox', 'aria-checked': isSel ? 'true' : 'false', tabindex: blocked ? '-1' : '0' },
          '<span class="fx-appico' + (useMono ? ' fx-mono' : '') + '" data-icon="' + esc0(pkg) + '">' + (useMono ? monogram(pkg) : '') + '</span>' +
          '<span class="fx-appinfo"><span class="fx-appname">' + esc0(label) + '</span>' +
          '<span class="fx-apppkg">' + esc0(pkg) + '</span></span>' +
          (blocked
            ? '<span class="fx-appwarn" title="' + esc0(t('cad_warn_system')) + '" aria-label="' + esc0(t('cad_warn_system')) + '">' + svg(ICO.info, 14) + '</span>'
            : '<span class="fx-appchk">' + svg(ICO.check, 14, true) + '</span>'));
        frag.appendChild(row);
      }
      listEl.appendChild(frag);
      rendered = end;
      if (!demo && typeof ksu !== 'undefined') {
        var imgs = listEl.querySelectorAll('.fx-appico[data-icon]:not([data-obs]):not(.fx-mono)');
        if (!iconObserver) {
          iconObserver = new IntersectionObserver(function (entries) {
            for (var k = 0; k < entries.length; k++) {
              if (entries[k].isIntersecting) {
                var span = entries[k].target;
                var img = document.createElement('img');
                img.className = 'fx-appimg';
                img.decoding = 'async';
                img.src = 'ksu://icon/' + span.dataset.icon;
                img.onerror = function () { this.remove(); };
                span.textContent = '';
                span.appendChild(img);
                iconObserver.unobserve(span);
              }
            }
          }, { root: listEl, rootMargin: '500px 0px' });
        }
        for (var j = 0; j < imgs.length; j++) {
          imgs[j].setAttribute('data-obs', '1');
          iconObserver.observe(imgs[j]);
        }
      } else {
        var monos = listEl.querySelectorAll('.fx-appico:not([data-mon])');
        for (var m = 0; m < monos.length; m++) {
          monos[m].setAttribute('data-mon', '1');
          if (!monos[m].textContent) monos[m].textContent = monogram(monos[m].dataset.icon);
        }
      }
    }

    function loadMore(e) {
      var s = e.currentTarget;
      if (s.scrollTop + s.clientHeight >= s.scrollHeight - 300 && rendered < filtered.length) render(false);
    }
    listEl.addEventListener('scroll', loadMore, { passive: true });
    body.addEventListener('scroll', loadMore, { passive: true });

    var opening = false;

    function open() {
      if (opening) return;
      opening = true;
      showLoading(t(cfg.loadingKey || 'wl_loading'));
      setTimeout(function () {
        wrap.classList.remove('fx-sfocus');
        listEl.innerHTML = '';
        selected = cfg.batch ? cfg.getSelected().slice() : cfg.getSelected();
        openModal(wrap);
        cfg.load().then(function () {
          if (cfg.batch) {
            base = cfg.getSelected().slice();
            selected = base.slice();
            refreshApply();
          }
          applyFilter();
          render(true);
        }).catch(function () {
          listEl.innerHTML = '<div class="fx-emptystate">' + esc0(t(cfg.emptyKey || 'wl_empty')) + '</div>';
        }).then(function () {
          opening = false;
          hideLoading();
        });
      }, 80);
    }

    wrap._open = open;
    return wrap;
  }

  function setInPlace(arr, items) {
    arr.length = 0;
    if (items) for (var i = 0; i < items.length; i++) arr.push(items[i]);
  }

  var scanCache = [];

  function loadGmsIso() {
    return runJSON('sh ' + MODDIR + '/scripts/gms_isolator.sh list 2>/dev/null', true).then(function (r) {
      var pk = r.packages || [];
      setInPlace(gmsisoCands, pk.map(function (x) { return x.pkg; }));
      setInPlace(gmsisoSel, pk.filter(function (x) { return !x.excluded; }).map(function (x) { return x.pkg; }));
    }).catch(function () {
      setInPlace(gmsisoCands, []);
      setInPlace(gmsisoSel, []);
    });
  }

  var pickerQueue = Promise.resolve();
  function queuePicker(fn) {
    var p = pickerQueue.then(fn, fn);
    pickerQueue = p.then(function () {}, function () {});
    return p;
  }

  var pickers = {
    wl: makePicker({
      id: 'wl', titleKey: 'wl_title', noticeKey: 'wl_notice', sysToggle: true, listScope: 'all',
      loadingKey: 'wl_loading', emptyKey: 'wl_empty',
      getSelected: function () { return wlPkgs; },
      load: function () {
        var jobs = [loadAllApps()];
        jobs.push(runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_wl 2>/dev/null').then(function (r) {
          setInPlace(wlPkgs, r.packages);
        }).catch(function () { setInPlace(wlPkgs, []); }));
        return Promise.all(jobs);
      },
      toggle: function (pkg, on) {
        return queuePicker(function () {
          return runJSON('sh ' + MODDIR + '/scripts/frosty.sh ' + (on ? 'add_wl' : 'remove_wl') + ' \'' + esc(pkg) + '\' 2>/dev/null')
            .then(function (r) { return r.status === 'ok'; })
            .catch(function () { return false; });
        });
      }
    }),
    ramwl: makePicker({
      id: 'ramwl', titleKey: 'ram_wl_title', noticeKey: 'ram_wl_notice', sysToggle: true, listScope: 'all',
      loadingKey: 'wl_loading', emptyKey: 'wl_empty',
      getSelected: function () { return ramwlPkgs; },
      load: function () {
        var jobs = [loadAllApps()];
        jobs.push(runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_ram_wl 2>/dev/null').then(function (r) {
          setInPlace(ramwlPkgs, r.packages);
        }).catch(function () { setInPlace(ramwlPkgs, []); }));
        return Promise.all(jobs);
      },
      toggle: function (pkg, on) {
        return queuePicker(function () {
          return runJSON('sh ' + MODDIR + '/scripts/frosty.sh ' + (on ? 'add_ram_wl' : 'remove_ram_wl') + ' \'' + esc(pkg) + '\' 2>/dev/null')
            .then(function (r) { return r.status === 'ok'; })
            .catch(function () { return false; });
        });
      }
    }),
    cad: makePicker({
      id: 'cad', titleKey: 'cad_title', noticeKey: 'cad_notice', sysToggle: false, listScope: 'scan', batch: true,
      loadingKey: 'wl_loading', emptyKey: 'cad_empty',
      getSelected: function () { return cadPkgs; },
      load: function () {
        var jobs = [loadAllApps()];
        jobs.push(run('sh ' + MODDIR + '/scripts/app_doze.sh prune 2>/dev/null', true).catch(function () {}).then(function () {
          return runJSON('sh ' + MODDIR + '/scripts/app_doze.sh list 2>/dev/null', true);
        }).then(function (r) {
          setInPlace(cadPkgs, r.packages);
        }).catch(function () { setInPlace(cadPkgs, []); }));
        jobs.push(run('sh ' + MODDIR + '/scripts/app_doze.sh scan 2>/dev/null', true).then(function (raw) {
          scanCache = raw ? raw.split('\n').filter(function (l) { return l.trim(); }) : [];
        }).catch(function () { scanCache = []; }));
        return Promise.all(jobs);
      },
      commit: function (added, removed) {
        return guarded(t('loading_applying_cad'), async function () {
          var args = added.map(function (p) { return '\'+' + esc(p) + '\''; })
            .concat(removed.map(function (p) { return '\'-' + esc(p) + '\''; })).join(' ');
          var r = await runJSON('sh ' + MODDIR + '/scripts/app_doze.sh sync ' + args + ' 2>/dev/null', true);
          if (r.status !== 'ok') throw new Error(t('err_backend'));
          toast(t(r.reboot ? 'toast_cad_synced_reboot' : 'toast_cad_synced'), 'ok');
          logAction(t('log_cad_applied'), 'ok');
          return true;
        });
      }
    }),
    gmsiso: makePicker({
      id: 'gmsiso', titleKey: 'gmsiso_title', noticeKey: 'gmsiso_notice', sysToggle: false, listScope: 'scan', batch: true,
      loadingKey: 'wl_loading', emptyKey: 'cad_empty',
      candidates: function () { return gmsisoCands; },
      getSelected: function () { return gmsisoSel; },
      load: function () {
        return Promise.all([loadAllApps(), loadGmsIso()]);
      },
      commit: function (added, removed) {
        return guarded(t('loading_applying_gms_isolator'), async function () {
          var args = added.map(function (p) { return '\'-' + esc(p) + '\''; })
            .concat(removed.map(function (p) { return '\'+' + esc(p) + '\''; })).join(' ');
          var r = await runJSON('sh ' + MODDIR + '/scripts/gms_isolator.sh sync ' + args + ' 2>/dev/null', true);
          if (r.status !== 'ok') throw new Error(t('err_backend'));
          toast(t('toast_gms_isolator_synced'), 'ok');
          logAction(t('log_gms_isolator_apps'), 'ok');
          return true;
        });
      }
    })
  };

  function openPicker(name) {
    var p = pickers[name];
    if (p && p._open) p._open();
  }

  // ── BSS options modal ──

  function switchRow(nameKey, descKey, checked, id) {
    return el('div', 'fx-optrow', null,
      '<div class="fx-optinfo"><span class="fx-optname" data-i18n="' + nameKey + '">' + esc0(t(nameKey)) + '</span>' +
      '<span class="fx-optdesc" data-i18n="' + descKey + '">' + esc0(t(descKey)) + '</span></div>' +
      '<label class="fx-switch"><input type="checkbox" data-bss="' + id + '"' + (checked ? ' checked' : '') + '><span class="fx-swtrack"><span class="fx-swknob"></span></span></label>');
  }

  var BSS_FIELDS = [
    ['bss_opt_datasaver', 'bss_opt_datasaver_desc', 'bss_datasaver'],
    ['bss_opt_hotword', 'bss_opt_hotword_desc', 'bss_soundtrigger_disabled'],
    ['bss_opt_fullbackup', 'bss_opt_fullbackup_desc', 'bss_fullbackup_deferred'],
    ['bss_opt_keybackup', 'bss_opt_keybackup_desc', 'bss_keyvaluebackup_deferred'],
    ['bss_opt_force_standby', 'bss_opt_force_standby_desc', 'bss_force_standby'],
    ['bss_opt_force_bg', 'bss_opt_force_bg_desc', 'bss_force_bg_check'],
    ['bss_opt_sensors', 'bss_opt_sensors_desc', 'bss_sensors_disabled'],
    ['bss_opt_max_refresh', 'bss_opt_max_refresh_desc', 'bss_max_refresh']
  ];

  function openBssModal() {
    var p = state.prefs;
    var body = el('div', 'fx-optlist');
    BSS_FIELDS.forEach(function (f) {
      body.appendChild(switchRow(f[0], f[1], !!p[f[2]], f[2]));
    });
    body.appendChild(el('div', 'fx-sectionhead', { 'data-i18n': 'bss_opt_gps' }, esc0(t('bss_opt_gps'))));
    var gpsOpts = [0, 1, 2, 3, 4].map(function (i) { return { v: i, l: t('bss_gps_' + i), d: t('bss_gps_hint_' + i) }; });
    body.appendChild(el('div', 'fx-optrow', null, selButton({ value: p.bss_gps_mode || 0, options: gpsOpts, attrs: ' data-bss-gps="1"' })));
    var actions = el('div', 'fx-modalactions', null,
      '<button class="fx-btn fx-btn-primary" data-bss-apply>' + esc0(t('bss_apply')) + '</button>');

    var shell = modalShell('fx-m-bss', 'bss_modal_title', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);
    shell.querySelector('.fx-modal-card').appendChild(actions);
    shell.addEventListener('click', function (e) {
      if (e.target === shell) closeModal(shell);
      if (e.target.closest && e.target.closest('[data-bss-apply]')) saveBss(shell);
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
  }

  async function setPrefOrThrow(key, val) {
    var r = await setPref(key, val);
    if (r.status !== 'ok') throw new Error(r.message || t('err_backend'));
  }

  async function saveOptions(shell, featKey, collect) {
    await guarded(t(FEATURES[featKey].loadOn), async function () {
      var changed = [];
      try {
        var edits = collect(shell);
        for (var i = 0; i < edits.length; i++) {
          var old = state.prefs[edits[i][0]];
          await setPrefOrThrow(edits[i][0], edits[i][1]);
          changed.push([edits[i][0], old]);
          state.prefs[edits[i][0]] = edits[i][2] !== undefined ? edits[i][2] : edits[i][1];
        }
        if (state.prefs[featKey]) {
          var r = await FEATURES[featKey].on();
          var st = await readState();
          if (st && FEATURES[featKey].state && !st[FEATURES[featKey].state]) throw new Error(t('err_not_applied'));
          logAction(r.msg, r.type);
        }
      } catch (e) {
        for (var j = changed.length - 1; j >= 0; j--) {
          state.prefs[changed[j][0]] = changed[j][1];
          try { await setPref(changed[j][0], changed[j][1]); } catch (e2) {}
        }
        throw new Error(tf('err_feature_failed', fname(featKey), e.message));
      }
      toast(t(state.prefs[featKey] ? 'toast_saved_applied' : 'toast_saved'), 'ok');
      closeModal(shell);
      render();
    });
  }

  function saveBss(shell) {
    return saveOptions(shell, 'battery_saver', function (sh) {
      var edits = [];
      sh.querySelectorAll('[data-bss]').forEach(function (inp) {
        var key = inp.getAttribute('data-bss'), want = inp.checked ? 1 : 0;
        if ((state.prefs[key] || 0) !== want) edits.push([key, want]);
      });
      var gpsBtn = sh.querySelector('[data-bss-gps]');
      var gpsMode = gpsBtn ? parseInt(gpsBtn.value, 10) : 0;
      if ((state.prefs.bss_gps_mode || 0) !== gpsMode) edits.push(['bss_gps_mode', gpsMode]);
      return edits;
    });
  }


  async function deleteFile(path, item) {
    var ok = await confirmSheet({ title: t('confirm_delete_title'), text: path.split('/').pop(), okLabel: t('confirm_delete_btn'), danger: true });
    if (!ok) return;
    try {
      await runStrict("rm -f '" + esc(path) + "'");
      if (item) item.remove();
    } catch (e) {
      toast(tf('err_feature_failed', t('io_btn_delete'), e.message), 'err');
    }
  }

  // ── SOO options modal ──

  var DELAYS = [1, 5, 10, 15, 20, 30, 60, 120, 180, 240];

  function sooRow(nameKey, descKey, control) {
    return el('div', 'fx-optrow', null,
      '<div class="fx-optinfo"><span class="fx-optname" data-i18n="' + nameKey + '">' + esc0(t(nameKey)) + '</span>' +
      '<span class="fx-optdesc" data-i18n="' + descKey + '">' + esc0(t(descKey)) + '</span></div>' + control);
  }

  function sooToggle(key, checked) {
    return '<label class="fx-switch"><input type="checkbox" data-soo="' + key + '"' + (checked ? ' checked' : '') + '><span class="fx-swtrack"><span class="fx-swknob"></span></span></label>';
  }

  function fmtMinutes(m) {
    var h = Math.floor(m / 60), r = m % 60;
    if (!h) return m + ' ' + t('unit_min');
    return r ? h + ' ' + t('unit_h') + ' ' + r + ' ' + t('unit_min') : h + ' ' + t('unit_h');
  }

  function toMinutes(v) {
    var n = parseInt(v, 10);
    return n >= 1 && n <= 1440 ? n : 5;
  }

  function readCustomDelay(group) {
    var hi = group.querySelector('[data-soo-h]'), mi = group.querySelector('[data-soo-m]');
    var hs = hi.value.trim() || '0', ms = mi.value.trim() || '0';
    var ok = /^[0-9]{1,3}$/.test(hs) && /^[0-9]{1,2}$/.test(ms);
    var h = ok ? parseInt(hs, 10) : 0, m = ok ? parseInt(ms, 10) : 0;
    var total = h * 60 + m;
    var valid = ok && m <= 59 && h <= 24 && total >= 1 && total <= 1440;
    hi.classList.toggle('fx-bad', !valid);
    mi.classList.toggle('fx-bad', !valid);
    return valid ? total : null;
  }

  function delayGroup(key, nameKey, descKey, minutes) {
    var preset = DELAYS.indexOf(minutes) !== -1;
    var opts = [{ v: 'custom', l: t('soo_custom') }].concat(DELAYS.map(function (d) { return { v: d, l: fmtMinutes(d) }; }));
    var group = el('div', 'fx-delaygroup');
    group.appendChild(sooRow(nameKey, descKey, selButton({
      compact: true, value: preset ? minutes : 'custom', options: opts, attrs: ' data-soo="' + key + '"'
    })));
    group.appendChild(el('div', 'fx-custom' + (preset ? '' : ' fx-open'), null,
      '<label class="fx-numfield"><span class="fx-numlbl">' + esc0(t('soo_custom_hours')) + '</span>' +
      '<input class="fx-num" type="number" inputmode="numeric" min="0" max="24" step="1" data-soo-h="' + key + '" value="' + Math.floor(minutes / 60) + '"></label>' +
      '<label class="fx-numfield"><span class="fx-numlbl">' + esc0(t('soo_custom_minutes')) + '</span>' +
      '<input class="fx-num" type="number" inputmode="numeric" min="0" max="59" step="1" data-soo-m="' + key + '" value="' + (minutes % 60) + '"></label>'));
    return group;
  }

  function openSooModal() {
    var p = state.prefs;
    var body = el('div', 'fx-optlist');
    body.appendChild(sooRow('soo_opt_wifi', 'soo_opt_wifi_desc', sooToggle('soo_kill_wifi', p.soo_kill_wifi)));
    body.appendChild(sooRow('soo_opt_bt', 'soo_opt_bt_desc', sooToggle('soo_kill_bt', p.soo_kill_bt)));
    body.appendChild(sooRow('soo_opt_data', 'soo_opt_data_desc', sooToggle('soo_kill_data', p.soo_kill_data)));
    body.appendChild(sooRow('soo_opt_nfc', 'soo_opt_nfc_desc', sooToggle('soo_kill_nfc', p.soo_kill_nfc)));
    body.appendChild(sooRow('soo_opt_location', 'soo_opt_location_desc', sooToggle('soo_kill_location', p.soo_kill_location)));
    body.appendChild(sooRow('soo_opt_sensors', 'soo_opt_sensors_desc', sooToggle('soo_kill_sensors', p.soo_kill_sensors)));
    body.appendChild(sooRow('soo_opt_panel_lpm', 'soo_opt_panel_lpm_desc', sooToggle('soo_kill_panel_lpm', p.soo_kill_panel_lpm)));
    body.appendChild(delayGroup('soo_conn_delay', 'soo_opt_conn_delay', 'soo_opt_conn_delay_desc', toMinutes(p.soo_conn_delay)));
    body.appendChild(sooRow('soo_opt_restore', 'soo_opt_restore_desc', sooToggle('soo_restore_on_unlock', p.soo_restore_on_unlock)));
    var cleanOpts = [
      { v: 'off', l: t('soo_ram_clean_off') }, { v: 'safe', l: t('soo_ram_clean_safe') },
      { v: 'aggressive', l: t('soo_ram_clean_aggressive') }, { v: 'extreme', l: t('soo_ram_clean_extreme') }
    ];
    body.appendChild(sooRow('soo_opt_ram_clean', 'soo_opt_ram_clean_desc',
      selButton({ compact: true, value: p.soo_ram_clean_mode, options: cleanOpts, attrs: ' data-soo="soo_ram_clean_mode"' })));
    var delay2 = delayGroup('soo_ram_clean_delay', 'soo_opt_ram_clean_delay', 'soo_opt_ram_clean_delay_desc', toMinutes(p.soo_ram_clean_delay));
    body.appendChild(delay2);
    delay2.style.display = p.soo_ram_clean_mode !== 'off' ? '' : 'none';
    body.addEventListener('change', function (e) {
      var key = e.target.getAttribute ? e.target.getAttribute('data-soo') : null;
      if (key === 'soo_ram_clean_mode') {
        delay2.style.display = e.target.value !== 'off' ? '' : 'none';
      } else if (key === 'soo_conn_delay' || key === 'soo_ram_clean_delay') {
        var grp = e.target.closest('.fx-delaygroup');
        var isCustom = e.target.value === 'custom';
        grp.querySelector('.fx-custom').classList.toggle('fx-open', isCustom);
        if (isCustom) readCustomDelay(grp);
      }
    });
    body.addEventListener('input', function (e) {
      var grp = e.target.closest ? e.target.closest('.fx-delaygroup') : null;
      if (grp && e.target.classList.contains('fx-num')) readCustomDelay(grp);
    });
    var actions = el('div', 'fx-modalactions', null,
      '<button class="fx-btn fx-btn-primary" data-soo-apply>' + esc0(t('soo_apply')) + '</button>');

    var shell = modalShell('fx-m-soo', 'soo_modal_title', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);
    shell.querySelector('.fx-modal-card').appendChild(actions);
    shell.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-soo-apply]')) saveSoo(shell);
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
  }

  function saveSoo(shell) {
    return saveOptions(shell, 'screen_off_opt', function (sh) {
      var edits = [];
      sh.querySelectorAll('[data-soo]').forEach(function (node) {
        var key = node.getAttribute('data-soo');
        var isDelay = /delay$/.test(key);
        var want;
        if (node.type === 'checkbox') {
          want = node.checked ? 1 : 0;
        } else if (isDelay) {
          var grp = node.closest('.fx-delaygroup');
          if (grp.style.display === 'none') return;
          if (node.value === 'custom') {
            want = readCustomDelay(grp);
            if (want === null) throw new Error(t('soo_custom_invalid'));
          } else {
            want = parseInt(node.value, 10);
          }
        } else {
          want = node.value;
        }
        if (String(state.prefs[key] !== undefined ? state.prefs[key] : '') !== String(want)) {
          edits.push([key, want, want]);
        }
      });
      return edits;
    });
  }


  // ── RAM cleaner modal ──

  var rcPoll = null;

  function openRamCleanModal() {
    var body = el('div', 'fx-rcwrap');
    var picker = el('div', 'fx-rcpicker', null,
      '<button class="fx-rcwl" data-rc-wl>' + esc0(trimGlyph(t('ram_wl_btn'))) + ' <span class="fx-pill" data-fx-picker-count="ramwl">0</span></button>' +
      '<p class="fx-rcsub" data-i18n="ram_cleaner_subtitle">' + esc0(t('ram_cleaner_subtitle')) + '</p>');
    var modeOpts = [['safe', 'ram_clean_safe_name', 'ram_clean_safe_desc'],
                    ['aggressive', 'ram_clean_aggressive_name', 'ram_clean_aggressive_desc'],
                    ['extreme', 'ram_clean_extreme_name', 'ram_clean_extreme_desc']]
      .map(function (m) { return { v: m[0], l: t(m[1]), d: t(m[2]) }; });
    var modes = el('div', 'fx-rcmodes', null,
      selButton({ name: t('ram_clean_mode'), value: 'safe', options: modeOpts, attrs: ' data-rc-mode="1"' }) +
      '<p class="fx-rcmodedesc" data-rc-desc>' + esc0(t('ram_clean_safe_desc')) + '</p>' +
      '<button type="button" class="fx-btn fx-btn-primary" data-rc-run>' + esc0(t('ram_clean_run')) + '</button>');
    picker.appendChild(modes);
    var processing = el('div', 'fx-rcproc', { style: 'display:none' },
      '<div class="fx-rcspinner"><div class="fx-spin"></div><div class="fx-rcmode-txt"></div></div>' +
      '<div class="fx-rcresults" style="display:none">' +
      '<div class="fx-rcstat"><span class="fx-rcval" data-rc-apps></span><span class="fx-rclbl" data-i18n="rc_stat_apps">' + esc0(t('rc_stat_apps')) + '</span></div>' +
      '<div class="fx-rcstat"><span class="fx-rcval" data-rc-freed></span><span class="fx-rclbl" data-i18n="rc_stat_freed">' + esc0(t('rc_stat_freed')) + '</span></div></div>');
    body.appendChild(picker);
    body.appendChild(processing);

    var shell = modalShell('fx-m-ramclean', 'ram_cleaner_title', null, {});
    var bodyWrap = shell.querySelector('.fx-modal-body');
    bodyWrap.appendChild(body);

    shell.addEventListener('click', function (e) {
      if (e.target === shell) { closeModal(shell); stopRcPoll(); }
      if (e.target.closest && e.target.closest('[data-rc-wl]')) openPicker('ramwl');
      var runBtn = e.target.closest ? e.target.closest('[data-rc-run]') : null;
      if (runBtn) startRamClean(shell, shell.querySelector('[data-rc-mode]').value);
    });
    shell.addEventListener('change', function (e) {
      if (!e.target.hasAttribute || !e.target.hasAttribute('data-rc-mode')) return;
      var d = shell.querySelector('[data-rc-desc]');
      if (d) d.textContent = t('ram_clean_' + e.target.value + '_desc');
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
  }

  function stopRcPoll() {
    if (rcPoll) { clearInterval(rcPoll); rcPoll = null; busy = false; }
  }

  async function startRamClean(shell, mode) {
    if (busy) return;
    busy = true;
    var picker = shell.querySelector('.fx-rcpicker');
    var proc = shell.querySelector('.fx-rcproc');
    var modeTxt = shell.querySelector('.fx-rcmode-txt');
    picker.style.display = 'none';
    proc.style.display = '';
    shell.querySelector('.fx-rcresults').style.display = 'none';
    modeTxt.textContent = t('ram_clean_' + mode + '_name');
    try {
      var r = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh ram_clean \'' + esc(mode) + '\' 2>/dev/null');
      if (r.status !== 'started' && r.status !== 'busy') throw new Error('ram_clean failed');
      rcPoll = setInterval(async function () {
        try {
          var p = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh ram_clean_poll 2>/dev/null');
          if (!p.running) {
            stopRcPoll();
            shell.querySelector('.fx-rcspinner').style.display = 'none';
            var res = shell.querySelector('.fx-rcresults');
            res.style.display = '';
            shell.querySelector('[data-rc-apps]').textContent = p.apps;
            shell.querySelector('[data-rc-freed]').textContent = p.freed ? (p.freed + ' MB') : '-';
            logAction(t('ram_clean_' + mode + '_name') + ': ' + p.apps + ' / ' + (p.freed || 0) + 'MB', 'ok');
          }
        } catch (e) { stopRcPoll(); }
      }, 1200);
    } catch (e) {
      toast(tf('log_load_failed', e.message), 'err');
      picker.style.display = '';
      proc.style.display = 'none';
      busy = false;
    }
  }

  // ── import / export modal ──

  function openIoModal() {
    var body = el('div', 'fx-iowrap');
    body.appendChild(el('button', 'fx-btn fx-btn-primary fx-ioexport', { 'data-io-export': '1' }, esc0(t('io_export'))));
    var list = el('div', 'fx-iolist', null, '<div class="fx-emptystate">' + esc0(t('io_loading')) + '</div>');
    body.appendChild(list);

    var shell = modalShell('fx-m-io', 'io_title', null, {});
    var bodyWrap = shell.querySelector('.fx-modal-body');
    bodyWrap.appendChild(body);

    shell.addEventListener('click', function (e) {
      if (e.target === shell) closeModal(shell);
      if (e.target.closest && e.target.closest('[data-io-export]')) {
        (async function () {
          var btn = shell.querySelector('[data-io-export]');
          btn.disabled = true;
          showLoading(t('io_loading'));
          try {
            var path = await runStrict('sh ' + MODDIR + '/scripts/frosty.sh export 2>&1');
            toast(tf('toast_exported', path.trim ? path.trim() : path), 'ok');
            logAction(t('toast_exported'), 'ok');
            loadIoList(shell);
          } catch (er) {
            toast(t('toast_export_failed'), 'err');
          }
          hideLoading();
          btn.disabled = false;
        })();
      }
      var impBtn = e.target.closest ? e.target.closest('[data-io-import]') : null;
      if (impBtn) {
        (async function () {
          impBtn.disabled = true;
          showLoading(t('io_loading'));
          var before = { prefs: Object.assign({}, state.prefs), cats: Object.assign({}, state.categories) };
          var ok = await run("sh '" + MODDIR + "/scripts/frosty.sh' import '" + esc(impBtn.getAttribute('data-io-import')) + "' 2>&1").then(function (r) { return r.trim() === 'OK'; });
          hideLoading();
          if (ok) {
            closeModal(shell);
            await loadPrefs();
            showLoading(t('loading_reverting_all'));
            var revFailed = await revertDisabled(before);
            hideLoading();
            if (revFailed.length) toast(tf('err_some_failed', revFailed.join(', ')), 'warn');
            else toast(t('toast_imported'), 'ok');
            if (counts().total > 0) await reapply();
          }
          else { toast(t('toast_import_failed'), 'err'); impBtn.disabled = false; }
        })();
      }
      var delBtn = e.target.closest ? e.target.closest('[data-io-del]') : null;
      if (delBtn) {
        var path = delBtn.getAttribute('data-io-del');
        var item = delBtn.closest('.fx-ioitem');
        deleteFile(path, item);
      }
      var renBtn = e.target.closest ? e.target.closest('[data-io-rename]') : null;
      if (renBtn) {
        var oldPath = renBtn.getAttribute('data-io-rename');
        var spanEl = renBtn.closest('.fx-ioitem').querySelector('.fx-ioname');
        var cur = spanEl.textContent;
        var nn = window.prompt(t('io_rename_prompt'), cur);
        if (!nn || nn === cur) return;
        var dir = oldPath.substring(0, oldPath.lastIndexOf('/') + 1);
        var newPath = dir + 'frosty_' + nn.replace(/[\/\:*?"<>|`$]/g, '_') + '.json';
        if (newPath === oldPath) return;
        run("[ -e '" + esc(newPath) + "' ] && echo EXISTS || { mv '" + esc(oldPath) + "' '" + esc(newPath) + "' && echo OK; }").then(function (out) {
          if (out.indexOf('OK') === -1) { toast(t('toast_rename_failed'), 'err'); return; }
          spanEl.textContent = nn;
          renBtn.setAttribute('data-io-rename', newPath);
          var ib = renBtn.closest('.fx-ioitem').querySelector('[data-io-import]');
          ib.setAttribute('data-io-import', newPath);
          var db = renBtn.closest('.fx-ioitem').querySelector('[data-io-del]');
          db.setAttribute('data-io-del', newPath);
        });
      }
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
    loadIoList(shell);
  }

  async function loadIoList(shell) {
    var list = shell.querySelector('.fx-iolist');
    if (!list) return;
    list.innerHTML = '<div class="fx-emptystate">' + esc0(t('io_loading')) + '</div>';
    try {
      var backups = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_backups 2>&1').catch(function () { return []; });
      if (!backups.length) {
        list.innerHTML = '<div class="fx-emptystate">' + esc0(t('io_empty')) + '</div>';
        return;
      }
      list.innerHTML = '';
      backups.forEach(function (b) {
        var name = b.name.replace('frosty_', '').replace('.json', '');
        var m = name.match(/(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/);
        var label = m ? m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] + ':' + m[6] : b.name;
        list.appendChild(el('div', 'fx-ioitem', null,
          '<span class="fx-ioname">' + esc0(label) + '</span>' +
          '<span class="fx-ioacts">' +
          '<button class="fx-icoact" data-io-import="' + esc0(b.path) + '" title="' + esc0(t('io_btn_import')) + '">' + svg(ICO.import, 17) + '</button>' +
          '<button class="fx-icoact" data-io-rename="' + esc0(b.path) + '" title="' + esc0(t('io_btn_rename')) + '">' + svg(ICO.rename, 15) + '</button>' +
          '<button class="fx-icoact fx-icoact-del" data-io-del="' + esc0(b.path) + '" title="' + esc0(t('io_btn_delete')) + '">' + svg(ICO.del, 17) + '</button>' +
          '</span>'));
      });
    } catch (e) {
      list.innerHTML = '<div class="fx-emptystate">' + esc0(t('io_error')) + '</div>';
    }
  }

  // ── bug report modal ──

  function openBugReportModal() {
    var body = el('div', 'fx-brwrap');
    body.appendChild(el('div', 'fx-notice', null, svg(ICO.info, 15) + '<span data-i18n="bugreport_notice">' + esc0(t('bugreport_notice')) + '</span>'));
    body.appendChild(el('button', 'fx-btn fx-btn-primary fx-brgen', { 'data-br-gen': '1' }, esc0(t('bugreport_generate'))));
    var list = el('div', 'fx-brlist', null, '<div class="fx-emptystate">' + esc0(t('io_loading')) + '</div>');
    body.appendChild(list);

    var shell = modalShell('fx-m-bugreport', 'bugreport_title', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);

    shell.addEventListener('click', function (e) {
      if (e.target === shell) closeModal(shell);
      if (e.target.closest && e.target.closest('[data-br-gen]')) {
        (async function () {
          var btn = shell.querySelector('[data-br-gen]');
          btn.disabled = true;
          showLoading(t('bugreport_generate'));
          try {
            var r = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh bug_report 2>&1');
            if (r.status === 'ok') { toast(t('bugreport_generated'), 'ok'); logAction(t('bugreport_generated'), 'ok'); }
            else toast(t('bugreport_failed'), 'err');
          } catch (er) { toast(t('bugreport_failed'), 'err'); }
          hideLoading();
          btn.disabled = false;
          loadBrList(shell);
        })();
      }
      var delBtn = e.target.closest ? e.target.closest('[data-br-del]') : null;
      if (delBtn) {
        deleteFile(delBtn.getAttribute('data-br-del'), delBtn.closest('.fx-britem'));
      }
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
    loadBrList(shell);
  }

  async function loadBrList(shell) {
    var list = shell.querySelector('.fx-brlist');
    if (!list) return;
    try {
      var reports = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_bug_reports 2>&1').catch(function () { return []; });
      if (!reports.length) {
        list.innerHTML = '<div class="fx-emptystate">' + esc0(t('bugreport_empty')) + '</div>';
        return;
      }
      list.innerHTML = '';
      reports.forEach(function (r) {
        list.appendChild(el('div', 'fx-britem', null,
          '<span class="fx-ioname">' + esc0(r.name) + '</span>' +
          '<button class="fx-icoact fx-icoact-del" data-br-del="' + esc0(r.path) + '" title="' + esc0(t('io_btn_delete')) + '">' + svg(ICO.del, 17) + '</button>'));
      });
    } catch (e) {
      list.innerHTML = '<div class="fx-emptystate">' + esc0(t('bugreport_empty')) + '</div>';
    }
  }

  // ── about modal ──

  var REPO_URL = 'https://github.com/drsexo/frosty';
  var SNOWFLAKE = 'M22 11h-4.17l3.24-3.24-1.41-1.42L15 11h-2V9l4.66-4.66-1.42-1.41L13 6.17V2h-2v4.17L7.76 2.93 6.34 4.34 11 9v2H9L4.34 6.34 2.93 7.76 6.17 11H2v2h4.17l-3.24 3.24 1.41 1.42L9 13h2v2l-4.66 4.66 1.42 1.41L11 17.83V22h2v-4.17l3.24 3.24 1.42-1.41L13 15v-2h2l4.66 4.66 1.41-1.42L17.83 13H22z';
  var GITHUB = 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

  function openLink(url) {
    function fallback() { window.open(url, '_blank', 'noopener'); }
    run('am start --user 0 -a android.intent.action.VIEW -d \'' + esc(url) + '\' >/dev/null 2>&1 && echo ok || echo fail')
      .then(function (out) { if (String(out).trim() !== 'ok') fallback(); })
      .catch(fallback);
  }

  function aboutRow(keyName, valAttr) {
    return '<div class="fx-abrow"><span class="fx-abkey">' + esc0(t(keyName)) + '</span><span class="fx-abval" ' + valAttr + '>-</span></div>';
  }

  async function openAboutModal() {
    var body = el('div', 'fx-about');
    body.innerHTML =
      '<div class="fx-abhero"><div class="fx-abico">' + svg(SNOWFLAKE, 54) + '</div>' +
      '<div class="fx-abname" data-ab-name>Frosty</div><div class="fx-abver" data-ab-ver hidden></div></div>' +
      '<div class="fx-abdesc" data-ab-desc></div>' +
      '<div class="fx-optlist fx-abinfo">' + aboutRow('about_author', 'data-ab-author') + aboutRow('about_build', 'data-ab-build') + aboutRow('about_id', 'data-ab-id') + '</div>' +
      '<button type="button" class="fx-btn fx-btn-primary fx-abgh" data-ab-gh>' + svg(GITHUB, 20) + '<span>' + esc0(t('about_github')) + '</span></button>';
    var shell = modalShell('fx-m-about', 'menu_about', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);
    shell.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-ab-gh]')) openLink(REPO_URL);
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
    shell.querySelector('[data-ab-desc]').textContent = t('about_desc');
    try {
      var raw = await run('cat ' + MODDIR + '/module.prop 2>/dev/null');
      var lines = {};
      raw.split('\n').forEach(function (l) {
        var eq = l.indexOf('=');
        if (eq > 0) lines[l.slice(0, eq).trim()] = l.slice(eq + 1).trim();
      });
      var verNode = shell.querySelector('[data-ab-ver]');
      if (lines.version) { verNode.textContent = 'v' + lines.version; verNode.hidden = false; }
      shell.querySelector('[data-ab-name]').textContent = lines.name || 'Frosty';
      shell.querySelector('[data-ab-author]').textContent = lines.author || '-';
      shell.querySelector('[data-ab-build]').textContent = lines.versionCode || '-';
      shell.querySelector('[data-ab-id]').textContent = lines.id || '-';
    } catch (e) {}
  }

  // ── small effects ──

  function animationsOn() {
    return document.documentElement.getAttribute('data-anim') !== 'off';
  }

  function snowfall() {
    if (!animationsOn() || document.querySelector('.fx-snow')) return;
    var box = el('div', 'fx-snow', { 'aria-hidden': 'true' });
    var w = window.innerWidth;
    for (var i = 0; i < 44; i++) {
      var glyph = i % 3 === 0;
      var size = glyph ? 10 + Math.random() * 12 : 3 + Math.random() * 5;
      var f = el('i', 'fx-flake' + (glyph ? ' g' : ''));
      f.style.left = Math.round(Math.random() * Math.max(0, w - size)) + 'px';
      f.style.width = size.toFixed(1) + 'px';
      f.style.height = size.toFixed(1) + 'px';
      f.style.setProperty('--dur', (3 + Math.random() * 1.6).toFixed(2) + 's');
      f.style.setProperty('--dly', (Math.random() * 1).toFixed(2) + 's');
      f.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 90) + 'px');
      f.style.setProperty('--rot', (glyph ? (Math.random() < 0.5 ? -1 : 1) * Math.round(120 + Math.random() * 200) : 0) + 'deg');
      box.appendChild(f);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 5900);
  }

  function spinRing(btn) {
    if (!animationsOn() || btn.classList.contains('fx-ring-spin')) return;
    var num = btn.querySelector('[data-fx-kpi]');
    var cn = counts();
    var to = cn.max ? Math.round(cn.total * 100 / cn.max) : 0;
    var t0 = performance.now();
    btn.classList.add('fx-ring-spin');
    function tick(now) {
      var k = Math.min(1, (now - t0) / 900);
      if (num) num.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + '%';
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    setTimeout(function () {
      btn.classList.remove('fx-ring-spin');
      if (num) num.textContent = to + '%';
    }, 1100);
  }

  // ── language modal ──

  function openLangModal() {
    var body = el('div', 'fx-langlist');
    LANGUAGES.forEach(function (l) {
      var cur = l[0].toLowerCase() === _lang.toLowerCase();
      var b = el('button', 'fx-langbtn' + (cur ? ' fx-langcur' : ''), cur ? { 'data-lang': l[0], 'aria-current': 'true' } : { 'data-lang': l[0] },
        '<span class="fx-langflag">' + esc0(l[1]) + '</span><span>' + esc0(l[2]) + '</span>' +
        '<i class="fx-flag fx-flag-' + l[0].toLowerCase() + '" aria-hidden="true"></i>');
      body.appendChild(b);
    });
    var shell = modalShell('fx-m-lang', 'lang_title', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);
    shell.addEventListener('click', function (e) {
      if (e.target === shell) closeModal(shell);
      var b = e.target.closest ? e.target.closest('.fx-langbtn') : null;
      if (b) { loadLang(b.getAttribute('data-lang')); render(); closeModal(shell); }
    });
    shell.dataset.fxDynamic = '1';
    openModal(shell);
  }

  // ── navigation ──

  function showView(id) {
    $all('[data-fx-view]').forEach(function (v) {
      var on = v.getAttribute('data-fx-view') === id;
      v.classList.toggle('fx-view-on', on);
    });
    $all('[data-fx-nav]').forEach(function (b) {
      b.classList.toggle('fx-nav-on', b.getAttribute('data-fx-nav') === id);
    });
    hooks.view.forEach(function (fn) { fn(id); });
  }

  // ── bindings ──

  var ACTIONS = {
    reapply: reapply
  };
  // old-stock behavior: "Configure Options" (BSS/SOO) shows the loading window
  // with the theme animation before the options form appears
  function openOptionsWithLoading(openFn) {
    showLoading(t('loading_options'));
    var t0 = Date.now();
    setTimeout(function () {
      openFn();
      // keep the loading card up for a perceptible beat, min 700ms total
      var rest = 700 - (Date.now() - t0);
      if (rest > 20) setTimeout(hideLoading, rest);
      else hideLoading();
    }, 450);
  }
  // ── appearance window ──

  var apRefresh = null;

  function apToggle(key, checked) {
    return '<label class="fx-switch"><input type="checkbox" data-ap="' + key + '"' + (checked ? ' checked' : '') + '><span class="fx-swtrack"><span class="fx-swknob"></span></span></label>';
  }

  function openAppearanceModal() {
    var T = window.FrostyTheme;
    if (!T) return;
    var s = T.get();
    var body = el('div', 'fx-apwrap');
    body.appendChild(el('div', 'fx-prev', null,
      '<div class="fx-prev-ring"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="21" fill="none" stroke-width="5"/>' +
      '<circle cx="26" cy="26" r="21" fill="none" stroke-width="5" stroke-dasharray="132" stroke-dashoffset="44" transform="rotate(-90 26 26)"/></svg></div>' +
      '<div class="fx-prev-txt"><span class="fx-optname">' + esc0(t('ap_preview')) + '</span><div class="fx-prev-bar"><i></i></div>' +
      '<div class="chip-row"><span class="chip on">' + esc0(t('lvl_moderate')) + '</span><span class="chip">' + esc0(t('lvl_balanced')) + '</span></div></div>'));
    var modeOpts = ['dark', 'light', 'auto'].map(function (m) { return { v: m, l: t('ap_mode_' + m) }; });
    var glassOpts = ['off', 'liquid', 'frost'].map(function (g) { return { v: g, l: t('ap_glass_' + g), d: t('ap_glass_' + g + '_desc') }; });
    var modeList = el('div', 'fx-optlist');
    modeList.appendChild(sooRow('ap_mode', 'ap_mode_desc', selButton({ compact: true, value: s.mode, options: modeOpts, attrs: ' data-ap-mode="1"' })));
    modeList.appendChild(sooRow('ap_glass', 'ap_glass_desc', selButton({ compact: true, value: s.glass, options: glassOpts, attrs: ' data-ap-glass="1"' })));
    modeList.appendChild(sooRow('ap_amoled', 'ap_amoled_desc', apToggle('amoled', s.amoled)));
    modeList.appendChild(sooRow('ap_anim', 'ap_anim_desc', apToggle('anim', s.anim)));
    body.appendChild(modeList);
    body.appendChild(el('div', 'fx-sectionhead', null, esc0(t('ap_palette'))));
    var grid = el('div', 'fx-palgrid', { role: 'group' });
    T.palettes.forEach(function (id) {
      grid.appendChild(el('button', 'fx-swatch', { type: 'button', 'data-pal': id, 'aria-pressed': s.palette === id ? 'true' : 'false' },
        '<span class="fx-swdot"></span><span>' + esc0(t('pal_' + id)) + '</span>'));
    });
    body.appendChild(grid);

    function refresh() {
      var st = T.get();
      grid.querySelectorAll('.fx-swatch').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-pal') === st.palette ? 'true' : 'false');
      });
      var am = modeList.querySelector('[data-ap="amoled"]');
      am.checked = st.amoled;
      am.disabled = st.theme !== 'dark';
      am.closest('.fx-optrow').classList.toggle('fx-dim', st.theme !== 'dark');
    }

    var shell = modalShell('fx-m-appearance', 'ap_title', null, {});
    shell.querySelector('.fx-modal-body').appendChild(body);
    shell.addEventListener('change', function (e) {
      var node = e.target;
      var key = node.getAttribute ? node.getAttribute('data-ap') : null;
      if (key) T.set(key, node.checked);
      else if (node.hasAttribute && node.hasAttribute('data-ap-mode')) T.set('mode', node.value);
      else if (node.hasAttribute && node.hasAttribute('data-ap-glass')) T.set('glass', node.value);
    });
    shell.addEventListener('click', function (e) {
      var sw = e.target.closest ? e.target.closest('.fx-swatch') : null;
      if (sw) T.set('palette', sw.getAttribute('data-pal'));
    });
    apRefresh = refresh;
    refresh();
    shell.dataset.fxDynamic = '1';
    openModal(shell);
  }

  var MODAL_OPENERS = {
    appearance: openAppearanceModal,
    bss: function () { openOptionsWithLoading(openBssModal); },
    soo: function () { openOptionsWithLoading(openSooModal); },
    ramclean: openRamCleanModal,
    io: openIoModal,
    bugreport: openBugReportModal,
    about: openAboutModal,
    lang: openLangModal
  };

  function openNamedModal(name) {
    var fn = MODAL_OPENERS[name];
    if (fn) fn();
  }

  function switchMarkup() {
    return '<label class="fx-switch"><input type="checkbox"><span class="fx-swtrack"><span class="fx-swknob"></span></span></label>';
  }

  function bind() {
    $all('[data-fx-switch]').forEach(function (slot) {
      if (!slot.querySelector('.fx-switch')) slot.innerHTML = switchMarkup();
    });

    document.addEventListener('change', function (e) {
      var row = e.target.closest ? e.target.closest('[data-fx-toggle], [data-fx-cat]') : null;
      if (row && e.target.type === 'checkbox') {
        if (row.hasAttribute('data-fx-toggle')) togglePref(row.getAttribute('data-fx-toggle'));
        else toggleCategory(row.getAttribute('data-fx-cat'));
      }
      var lsel = e.target.closest ? e.target.closest('[data-fx-levelsel]') : null;
      if (lsel) { pickLevel(lsel.getAttribute('data-fx-levelsel'), lsel.value); return; }
      var psel = e.target.closest ? e.target.closest('[data-fx-presetsel]') : null;
      if (psel) Promise.resolve(applyPreset(psel.value)).then(function () { render(); });
    });

    document.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-fx-toggle], [data-fx-cat]') : null;
      if (row && !e.target.closest('.fx-switch') && !e.target.closest('a, button')) {
        var input = row.querySelector('input[type=checkbox]');
        if (input) { input.checked = !input.checked; input.dispatchEvent(new Event('change', { bubbles: true })); }
      }

      var nav = e.target.closest ? e.target.closest('[data-fx-nav]') : null;
      if (nav) { showView(nav.getAttribute('data-fx-nav')); return; }

      var ch = e.target.closest ? e.target.closest('[data-fx-choice]') : null;
      if (ch) { chooseFor(ch); return; }

      var brand = e.target.closest ? e.target.closest('#brand-btn') : null;
      if (brand) { snowfall(); return; }

      var ringBtn = e.target.closest ? e.target.closest('[data-fx-ring]') : null;
      if (ringBtn) { spinRing(ringBtn); return; }

      var act = e.target.closest ? e.target.closest('[data-fx-action]') : null;
      if (act) {
        var fn = ACTIONS[act.getAttribute('data-fx-action')];
        if (fn) fn();
        return;
      }

      var mo = e.target.closest ? e.target.closest('[data-fx-modal-open]') : null;
      if (mo) {
        var mfn = MODAL_OPENERS[mo.getAttribute('data-fx-modal-open')];
        if (mfn) mfn();
        return;
      }

      var po = e.target.closest ? e.target.closest('[data-fx-picker-open]') : null;
      if (po) { openPicker(po.getAttribute('data-fx-picker-open')); return; }

      var closer = e.target.closest ? e.target.closest('[data-fx-modal-close]') : null;
      if (closer) {
        var modal = closer.closest('.fx-modal');
        if (modal) closeModal(modal);
        return;
      }

      var bulk = e.target.closest ? e.target.closest('[data-fx-cat-bulk]') : null;
      if (bulk) { toggleAllCategories(bulk.getAttribute('data-fx-cat-bulk') === 'on'); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (openPop) closePop(); else closeTopModal();
    });

    window.addEventListener('popstate', function () {
      if (historyPushCount > 0) historyPushCount--;
      if (openPop) {
        closePop();
        try { history.pushState({ fxModal: true }, ''); historyPushCount++; } catch (e) {}
        return;
      }
      closeTopModal();
    });

    window.addEventListener('resize', closePop);
    document.addEventListener('scroll', function (e) {
      if (openPop && !openPop.pop.contains(e.target)) closePop();
    }, true);
    if (window.FrostyTheme) window.FrostyTheme.onChange(function () { if (apRefresh) apRefresh(); });

    var scroller = document.getElementById('app');
    var bar = document.querySelector('.appbar');
    if (scroller && bar) {
      var onScroll = function () { bar.classList.toggle('scrolled', scroller.scrollTop > 6); };
      scroller.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var copyBtn = document.querySelector('[data-fx-log-copy]');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = logs.map(function (r) { return r.ts + '  ' + r.msg; }).join('\n');
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast(t('toast_log_copied'), 'ok'); })
          .catch(function () { toast(t('toast_copy_failed'), 'err'); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); toast(t('toast_log_copied'), 'ok'); }
        catch (er) { toast(t('toast_copy_failed'), 'err'); }
        ta.remove();
      }
    });
    var clearBtn = document.querySelector('[data-fx-log-clear]');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      logs = [];
      $all('[data-fx-log]').forEach(function (box) { box.innerHTML = ''; });
    });

    var initial = document.querySelector('[data-fx-nav][data-fx-initial]') ||
                  document.querySelector('nav [data-fx-nav]') ||
                  document.querySelector('[data-fx-nav]');
    showView(initial ? initial.getAttribute('data-fx-nav') : 'home');
  }

  // ── pull to refresh ──

  function setupPtr() {
    var ptr = el('div', 'fx-ptr', null,
      svg('M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z', 24));
    document.body.appendChild(ptr);
    var startY = 0, pulling = false, threshold = 72, rafId = null, currentDist = 0;
    var scroller = document.querySelector('[data-fx-scroll]') || document.documentElement;

    function frame() {
      var progress = Math.min(currentDist / threshold, 1);
      ptr.style.opacity = progress;
      ptr.style.transform = 'translateX(-50%) translateY(' + Math.min(currentDist * 0.4, 36) + 'px) rotate(' + (progress * 360) + 'deg)';
      rafId = null;
    }
    document.addEventListener('touchstart', function (e) {
      if (anyModalOpen()) return;
      var st = scroller.scrollTop || window.scrollY || 0;
      if (st <= 0) { startY = e.touches[0].clientY; pulling = true; }
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!pulling) return;
      var dist = e.touches[0].clientY - startY;
      if (dist > 0) {
        currentDist = dist;
        if (!rafId) rafId = requestAnimationFrame(frame);
      } else {
        pulling = false;
        ptr.style.opacity = 0;
        ptr.style.transform = 'translateX(-50%)';
      }
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!pulling) return;
      var dist = e.changedTouches[0].clientY - startY;
      pulling = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      ptr.style.opacity = 0;
      ptr.style.transform = 'translateX(-50%)';
      if (dist > threshold && !busy) { loadPrefs(); toast(t('toast_refreshed'), 'ok'); }
    });
  }

  // ── polling ──

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () {
      if (!busy && document.visibilityState === 'visible') loadPrefs();
    }, 8000);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPolling();
    else if (!demo) startPolling();
  });

  // ── init ──

  var moduleVersion = '';
  async function loadModuleVersion() {
    try {
      var raw = await run('cat ' + MODDIR + '/module.prop 2>/dev/null');
      if (demo) {
        try { var pr = await fetch('../module.prop'); if (pr.ok) raw = await pr.text(); } catch (e2) {}
      }
      var m = /^version=(.*)$/m.exec(raw || '');
      moduleVersion = m ? m[1].trim() : '';
    } catch (e) { moduleVersion = ''; }
    $all('[data-fx-version]').forEach(function (n) { if (moduleVersion) n.textContent = 'v' + moduleVersion; });
  }

  async function init() {
    ensureChrome();

    try {
      var resp = await fetch('locales/languages.json');
      var langMap = await resp.json();
      LANGUAGES = Object.keys(langMap).map(function (code) {
        return [code, code === 'en' ? 'EN' : code.toUpperCase().slice(0, 2), langMap[code]];
      });
    } catch (e) {
      LANGUAGES = [['en', 'EN', 'English']];
    }

    await initLang();
    showLoading(t('loading_default'));
    bind();
    setupPtr();
    loadModuleVersion();

    if (demo) {
      var bar = el('div', 'fx-demobar', null,
        svg(ICO.info, 13) + '<span>Preview mode - no root bridge detected</span>');
      document.body.appendChild(bar);
      requestAnimationFrame(function () { bar.classList.add('show'); });
      setTimeout(function () { bar.classList.remove('show'); }, 6000);
      bar.addEventListener('click', function () { bar.classList.remove('show'); });
    }

    await loadPrefs();
    log(t('log_webui_ready'), 'ok');
    if (!demo && counts().total > 0) {
      var applied = await run('[ -f "' + MODDIR + '/tmp/applied" ] && echo 1 || echo 0');
      if (applied.trim() !== '1') { log(t('log_not_applied'), 'warn'); toast(t('log_not_applied')); }
    }
    if (!demo) startPolling();

    try {
      var wl = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_wl 2>/dev/null');
      setInPlace(wlPkgs, wl.packages);
    } catch (e) {}
    try {
      var cad = await runJSON('sh ' + MODDIR + '/scripts/app_doze.sh list 2>/dev/null');
      setInPlace(cadPkgs, cad.packages);
    } catch (e) {}
    try {
      var ramwl = await runJSON('sh ' + MODDIR + '/scripts/frosty.sh list_ram_wl 2>/dev/null');
      setInPlace(ramwlPkgs, ramwl.packages);
    } catch (e) {}
    await loadGmsIso();
    updatePickerCounts();
    render();

    hideLoading();
    hooks.ready.forEach(function (fn) { fn(); });
  }

  function on(event, fn) {
    if (hooks[event]) hooks[event].push(fn);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.body.removeAttribute('unresolved');
    init();
  });

  return {
    demo: demo,
    MODDIR: MODDIR,
    exec: exec, run: run,
    t: t, tf: tf, tkey: tkey,
    init: init,
    on: on,
    toast: toast,
    showLoading: showLoading, updateLoading: updateLoading, hideLoading: hideLoading,
    refresh: loadPrefs,
    get state() { return state; },
    counts: counts,
    openPicker: openPicker,
    openModal: openNamedModal,
    showView: showView,
    log: log,
    getLang: function () { return _lang; }
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-fx-nav]').forEach(function (el) {
    if (el.tagName === 'BUTTON' || el.tagName === 'A') return;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  });
  document.querySelectorAll('[data-fx-log]').forEach(function (el) {
    el.setAttribute('role', 'log');
    el.setAttribute('aria-live', 'polite');
  });
});
