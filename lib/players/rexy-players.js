// =====================================================================
//  Rexy Players: the standard 1 / 2 player menu and controls for every Rexy Arcade game.
//  It is lifted from Pea Shooter, so every game gets the same setup:
//   - a title card with the Rexy Arcade logo, the game's logo, a how-to list,
//     1 Player / 2 Players / 🎮 Controls, a key summary for each player, and credits
//   - each player picks a device (👆 touch / 🖱️ mouse / ⌨️ keys / 🎮 pad), and every button can be remapped
//     (saved in this browser)
//   - "🎮 One pad, two players" (game decks only: Steam Deck, ROG Ally, Legion Go): P1 uses the left half of the pad, P2 the right half
//   - pads are read the same way on every browser, including the raw Linux / Steam Deck layout
//   - touch: a thumb stick (or drag to aim) plus big on-screen buttons, with each player's thumbs on their own end
//   - split screen for 2 players, pause on Esc / Start / alt-tab / Steam overlay, gamepad menu navigation
//
//  It has no game in it and nothing 3D: it hands the game an aim amount and button presses each frame.
//  See README.md next to this file for how to use it. Copy this file into the game's folder; don't edit the copy.
//  Fix it here in Rexy Arcade/lib/players/ and copy it again.
// =====================================================================
export const KIT_VERSION = '1.6.7';   // 1.6.7: ← Exit to arcade on the title and pause cards when the game runs inside the arcade (opt.exitButton, opt.onExit); opt.pauseExtra; unknown pause buttons go to opt.onMenu
                                      // 1.6.6: opt.modesFirst: the 1P / 2P / Controls buttons (and key summary) sit above the how-to list
                                      // (was: 1.6.5)   // 1.6.5: Sensitivity ×1 by default on every device (saved values reset once); Null drift band = the biggest reading at rest, no margin
                                      // 1.6.4: 1.6.4: "One pad, two players" only on a game deck (Steam Deck, ROG Ally, Legion Go) or with opt.sharedPad: true
                                      // 1.6.3: Null drift: measure the bound axes at rest and ignore that much either side
                                      // 1.6.2: Rexy Wheels joystick = axes 3/4, ×3 speed; bound axes are linear with no deadband; Wheel feel removed
                                      // 1.6.1: 🎡 Rexy Wheels (joystick) preset, live axis readout in Controls, kit version shown
                                      // 1.6: bind any pad axis by listening (Rexy Wheels in joystick mode), Sensitivity for every device
                                      // 1.5: Controls button on its own row (portrait screens); "One pad, two players" only with a twin-stick pad
                                      // 1.4: moveFilter — a move-mode game can vet each raw mouse event (pointer-warp guard)
                                      // 1.3: stable page hooks for platform shells (#overlay, #card, .modes…), onState

const isTouch = matchMedia('(pointer:coarse)').matches;
const canTouch = isTouch || navigator.maxTouchPoints > 0;
const isIPhone = /iPhone|iPod/.test(navigator.userAgent);
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
// inside the Rexy Arcade page (same-origin iframe)? Opened on its own there's no arcade to go back to.
export const inArcade = () => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch (e) { return false; } };
// close the game and go back to the arcade's list (arcade.js closes the game when its hash goes empty)
export function exitToArcade() { try { if (document.exitPointerLock) document.exitPointerLock(); window.parent.location.hash = ''; } catch (e) {} }

// ---- names shown in menus ----
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L-stick', 'R-stick', 'D-up', 'D-down', 'D-left', 'D-right'];
const MOUSE_NAMES = ['Left click', 'Middle click', 'Right click', 'Back button', 'Fwd button'];
const KEY_NAMES = { Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=',
  Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl',
  ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt', Enter: 'Enter', Tab: 'Tab', Backspace: 'Bksp' };
const DEV_LABEL = { touch: '👆 Touch', mouse: '🖱️ Mouse', keyboard: '⌨️ Keys', gamepad: '🎮 Pad', rexy: '🎡 Rexy Wheels (joystick)' };
export const keyName = c => !c ? '—' : KEY_NAMES[c] || c.replace(/^Key|^Digit|^Numpad/, '');

// ---- gamepads ----
// A pad input is a button number, an axis pushed past half-way ('a5+', 'a2-'), or a named control ('LT', 'RB', 'START'…).
// Named controls are worked out per pad: browsers that know the pad use the standard layout; otherwise (e.g. Firefox on
// Linux / Steam Deck) it's the raw Xbox-style layout, where the triggers are axes 2 and 5 and the right stick is axes 3/4.
const NAMED = {
  standard: { LT: 6, RT: 7, LB: 4, RB: 5, A: 0, B: 1, X: 2, Y: 3, START: 9, DU: 12, DD: 13, DL: 14, DR: 15 },
  raw: { LT: 'a2+', RT: 'a5+', LB: 4, RB: 5, A: 0, B: 1, X: 2, Y: 3, START: 7, DU: 'a7-', DD: 'a7+', DL: 'a6-', DR: 'a6+' },
};
const layoutOf = pad => pad.mapping === 'standard' || pad.axes.length < 6 ? 'standard' : 'raw';
const resolvePad = (pad, b) => typeof b === 'string' && b in NAMED.standard ? NAMED[layoutOf(pad)][b] : b;
const stickAxes = (pad, which) => which === 'left' ? [0, 1] : layoutOf(pad) === 'standard' ? [2, 3] : [3, 4];
const padVal = (pad, b) => {
  b = resolvePad(pad, b);
  if (typeof b === 'number') return !!pad.buttons[b]?.pressed;
  const m = /^a(\d+)([+-])$/.exec(b || ''); if (!m) return false;
  const v = pad.axes[+m[1]] || 0; return m[2] === '+' ? v > 0.5 : v < -0.5;
};
export const padAnalog = (pad, b) => {   // 0..1: how far a trigger is pulled (buttons are 0 or 1)
  const trigger = b === 'LT' || b === 'RT';
  b = resolvePad(pad, b);
  if (typeof b === 'number') { const x = pad.buttons[b]; return x ? (x.value > 0 ? x.value : x.pressed ? 1 : 0) : 0; }
  const m = /^a(\d+)([+-])$/.exec(b || ''); if (!m) return 0;
  const v = pad.axes[+m[1]] || 0, d = m[2] === '+' ? v : -v;
  // the raw layout's triggers rest at -1 and pull to +1; other axes rest at 0
  return Math.max(0, Math.min(1, trigger ? (d + 1) / 2 : d));
};
const NICE = { START: 'Start', DU: 'D-up', DD: 'D-down', DL: 'D-left', DR: 'D-right' };
export const padName = b => { if (typeof b === 'string' && b in NAMED.standard) return NICE[b] || b; if (typeof b === 'number') return PAD_NAMES[b] || 'Btn ' + b; const m = /^a(\d+)([+-])$/.exec(b || ''); return m ? `Axis ${m[1]}${m[2]}` : '—'; };
const connectedPads = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean);
// a game deck: a handheld whose built-in pad two people can share (Steam Deck: Valve, USB vendor 28de; ROG Ally: ASUS
// 0b05; Legion Go: Lenovo 17ef; or running on SteamOS). Ordinary pads don't count: each player has their own.
const deckPad = () => /steamos|steamdeck/i.test(navigator.userAgent) || connectedPads().some(p => /steam|valve|28de|rog ally|0b05|legion|17ef/i.test(p.id));
const deadzone = v => Math.abs(v) < 0.15 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.15) / 0.85, 1.6);

// =====================================================================
//  createPlayers(options) — see README.md for every option
// =====================================================================
export function createPlayers(o) {
  // mode 'aim'  (Pea Shooter): the stick / mouse turns a view. aim is in radians.
  // mode 'move' (Rexy Racer):   the stick / mouse moves a marker or car. aim (also called move) is in screen pixels,
  //                             one mouse count = one pixel, so Rexy Wheels feel exactly like the desktop pointer.
  const move = o.mode === 'move';
  const opt = {
    storageKey: o.id + '.controls',
    arcadeLogo: 'rexy-arcade-logo.webp',
    designer: 'Rob Portazier',
    players: 2,            // 1 for single-player games: no 2 Players button, no P2 column
    sensitivity: true,     // a per-player, per-device Sensitivity row in Controls (set false to hide it)
    rexyAxes: [3, 4],      // 🎡 Rexy Wheels in joystick mode: pan wheel, tilt wheel
    rexyButtons: [0, 2],   // ...and the joystick buttons for the game's 1st and 2nd actions (fire, aim/zoom)
    rexySpeed: 3,          // ...and how much faster than a thumb stick they turn (on top of Sensitivity)
    sharedPad: 'auto',     // the One pad, two players button: 'auto' = only on a game deck; true = always; false = never
    rawMouse: move,        // ask for raw, un-accelerated mouse counts (best for Rexy Wheels)
    stickLabel: move ? 'Move' : 'Aim',
    ...(move ? {
      lookSpeed: 650, touchSpeed: 520, keySpeed: [160, 650], mouseSens: 1, dragSens: 1, dragMouseGain: 1,   // pixels
    } : {
      lookSpeed: 2.4,        // gamepad stick, radians a second at full push
      touchSpeed: 1.6,       // on-screen thumb stick, radians a second at full push
      keySpeed: [0.45, 1.8], // keys: start slow for fine aim, build up to this over 0.7 s
      mouseSens: 0.0022,     // radians per pixel with the cursor locked
      dragSens: 0.0045,      // radians per pixel dragging a finger
      dragMouseGain: 1.5,    // mouse without a lock: drag to aim, a bit faster
    }),
    ...o,
  };
  const actions = opt.actions || [];   // [{ id, label, verb, keys:[P1,P2], pad, shared:[P1,P2], mouse, touch, latch }] — may be empty
  const A0 = actions[0] || { id: '' };
  const maxP = opt.players === 1 ? 1 : 2;
  const join = (...parts) => parts.filter(Boolean).join(' · ');
  const canvas = opt.canvas;
  const $ = id => document.getElementById(id);

  // ---------------- page furniture: HUD panes, touch controls, overlay card ----------------
  injectStyle();
  const hud = document.createElement('div'); hud.id = 'rxp-hud';
  const pauseBtn = document.createElement('button'); pauseBtn.id = 'rxp-pausebtn'; pauseBtn.setAttribute('aria-label', 'Pause'); pauseBtn.textContent = '❚❚';
  hud.append(pauseBtn);
  // the kit owns #overlay / #card: a game that still has its own would hide the kit's menu, so take it out
  for (const id of ['overlay', 'card']) { const old = document.getElementById(id); if (old) { console.warn('rexy-players: removing the old #' + id + ' (the kit makes it)'); old.remove(); } }
  const overlay = document.createElement('div'); overlay.id = 'overlay'; overlay.className = 'hide';
  overlay.innerHTML = '<div class="rxp-card" id="card"></div>';
  document.body.append(hud, overlay);
  const card = $('card');

  const panes = [0, 1].map(i => {
    const pane = document.createElement('div'); pane.className = 'rxp-pane'; pane.dataset.i = i;
    pane.innerHTML = `<div class="rxp-stick"><div class="rxp-knob"></div></div>` +
      actions.filter(a => a.touch).map((a, k) => `<button class="rxp-tb rxp-b${k}" data-act="${a.id}">${a.touch}</button>`).join('');
    hud.prepend(pane);
    return pane;
  });

  // ---------------- settings ----------------
  const DEFAULT_CFG = () => ({ p: [0, 1].map(i => ({
    device: i === 0 ? (isTouch ? 'touch' : 'mouse') : (isTouch ? 'touch' : 'keyboard'),
    pad: i, touch: 'stick', stick: 'any', sens: 1, sensV: 2, invX: false, invY: false, swap: false,
    pdirs: { u: 'DU', d: 'DD', l: 'DL', r: 'DR' },   // pad buttons that move (D-pad unless remapped)
    axes: { x: null, y: null, dz: { x: 0, y: 0 } },   // stick 'axes': any two pad axes, bound by listening. Read straight (no curve): how far = how fast.
                                                     // dz: the ± drift each axis shows at rest, set by Null drift, and ignored
    sensBy: {},                                     // Sensitivity for each device (falls back to sens)
    keys: { ...(i === 0 ? { u: 'KeyW', d: 'KeyS', l: 'KeyA', r: 'KeyD' } : { u: 'KeyI', d: 'KeyK', l: 'KeyJ', r: 'KeyL' }),
      ...Object.fromEntries(actions.map(a => [a.id, (a.keys || [])[i] || ''])) },
    pads: Object.fromEntries(actions.map(a => [a.id, Array.isArray(a.pad) ? a.pad[i] : a.pad])),
    mouse: Object.fromEntries(actions.filter(a => a.mouse != null).map(a => [a.id, a.mouse])),
  })) });
  let CFG = DEFAULT_CFG();
  try {   // saved settings, topped up with anything newer versions added
    const saved = JSON.parse(localStorage.getItem(opt.storageKey));
    if (saved && saved.p && saved.p.length === 2) CFG.p = CFG.p.map((d, i) => ({ ...d, ...saved.p[i], keys: { ...d.keys, ...saved.p[i].keys }, pads: { ...d.pads, ...saved.p[i].pads }, mouse: { ...d.mouse, ...saved.p[i].mouse }, pdirs: { ...d.pdirs, ...saved.p[i].pdirs }, axes: { ...d.axes, ...saved.p[i].axes }, sensBy: { ...saved.p[i].sensBy } }));
    for (const c of CFG.p) if (c.device === 'touch' && !canTouch) c.device = 'keyboard';
    if (saved && saved.p) CFG.p.forEach((c, i) => { if (!saved.p[i] || saved.p[i].sensV !== 2) { c.sens = 1; c.sensBy = {}; c.sensV = 2; } });   // 1.6.5: everyone starts again from ×1 (Rob)
    for (const c of CFG.p) if (c.rexy && c.axes.x === 0 && c.axes.y === 1) { c.axes.x = opt.rexyAxes[0]; c.axes.y = opt.rexyAxes[1]; }   // kit 1.6.1 had the wrong Rexy axes
  } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem(opt.storageKey, JSON.stringify(CFG)); } catch (e) {} };
  const DEVICES = () => [...(canTouch ? ['touch'] : []), 'mouse', 'keyboard', 'gamepad'];

  // ---------------- state ----------------
  let state = 'menu', twoP = false;
  const setState = st => { if (st === state) return; state = st; opt.onState && opt.onState(st); };
  const count = () => twoP ? 2 : 1;
  const devOf = i => CFG.p[i].device;
  const mousePlayer = () => [0, 1].slice(0, count()).find(i => devOf(i) === 'mouse');
  const keys = new Set(), mouseBtns = new Set(), touches = new Map();
  let nulling = null;   // Null drift in progress: { i, t0, max: {x, y} } — measuring the bound axes while they sit still
  let binding = null, mouseLockFailed = false, mDrag = null, lastTouchT = -1e9;
  const look = [{ x: 0, y: 0 }, { x: 0, y: 0 }];          // aim built up by mouse / drag events since the last poll
  const pressQ = [new Set(), new Set()];                 // button presses since the last poll
  const latched = [{}, {}], touchHeld = [{}, {}];        // touch buttons
  const stickV = [{ x: 0, y: 0 }, { x: 0, y: 0 }], stickRate = [{ x: 0, y: 0 }, { x: 0, y: 0 }], held = [0, 0];
  const padPrev = {};   // `${pad}:${input}` → held last frame, so a press only counts once
  const padPressed = (pad, b) => padVal(pad, b) && !padPrev[pad.index + ':' + resolvePad(pad, b)];
  const devKey = c => c.device === 'gamepad' && c.rexy ? 'rexy' : c.device;   // Rexy Wheels in joystick mode are a gamepad with their own preset
  const sensOf = c => (c.sensBy && c.sensBy[devKey(c)]) || 1;   // this player's Sensitivity for the device they're using (×1 until they change it)
  const padsFor = c => c.pad === -1 ? connectedPads() : connectedPads().filter(q => q.index === c.pad);   // -1 = any pad

  function refreshDevices() {
    panes.forEach((pane, i) => {
      pane.classList.toggle('touchctl', devOf(i) === 'touch' && i < count());
      pane.classList.toggle('dragmode', CFG.p[i].touch === 'drag');
      pane.querySelectorAll('.rxp-tb').forEach(b => b.classList.toggle('on', !!latched[i][b.dataset.act]));
    });
    document.body.classList.toggle('rxp-two', twoP);
    document.body.classList.toggle('rxp-hastouch', [0, 1].slice(0, count()).some(i => devOf(i) === 'touch'));
  }

  // ---------------- the card ----------------
  function showCard(html, onGo) {
    card.innerHTML = html; overlay.classList.remove('hide');
    card.classList.toggle('menu', html.includes('rxp-menuhead'));
    card.querySelectorAll('button[data-m]').forEach(b => b.onclick = e => { e.stopPropagation(); onGo && onGo(b.dataset.m, b); });
    card.scrollTop = 0;
  }
  const hideCard = () => overlay.classList.add('hide');

  function ctlSummary(i) {
    const c = CFG.p[i], k = c.keys;
    const tAct = actions.filter(a => a.touch);
    if (c.device === 'touch') return join(c.touch === 'drag' ? '👆 drag to ' + opt.stickLabel.toLowerCase() : '🕹️ stick ' + opt.stickLabel.toLowerCase() + 's', ...tAct.map(a => `<kbd>${a.touch}</kbd>${a.latch ? ' on/off' : ''}`));
    if (c.device === 'gamepad' && c.rexy) return join('🎡 Rexy Wheels', ...actions.map(a => `<kbd>Btn ${c.pads[a.id]}</kbd> ${a.label.toLowerCase()}`));
    if (c.device === 'gamepad') return join(`🎮 ${c.pad === -1 ? 'any pad' : 'pad ' + (c.pad + 1)}${{ left: ' L stick', right: ' R stick', buttons: ' buttons', axes: ' axes', any: '' }[c.stick] || ''}`, ...actions.map(a => `<kbd>${padName(c.pads[a.id])}</kbd> ${a.label.toLowerCase()}`));
    const aim = c.device === 'mouse' ? '🖱️ ' + opt.stickLabel.toLowerCase() : ['u', 'l', 'd', 'r'].map(n => `<kbd>${keyName(k[n])}</kbd>`).join('') + ' ' + opt.stickLabel.toLowerCase();
    return join(aim, ...actions.map(a => {
      const m = c.device === 'mouse' && c.mouse[a.id] != null ? MOUSE_NAMES[c.mouse[a.id]].replace(' click', '-click').replace('Left-click', 'click').toLowerCase() + ' / ' : '';
      return `${m}<kbd>${keyName(k[a.id])}</kbd> ${a.label.toLowerCase()}`;
    }));
  }
  // the 🎮 line on the title card, written for whatever P1 is using
  function howToControl() {
    const c = CFG.p[0];
    const L = opt.stickLabel.toLowerCase(), list = a => a.filter(Boolean).join(', ');
    if (c.device === 'touch') return list([`Thumb stick (or drag) to ${L}`, ...actions.filter(a => a.touch).map(a => `<b>${a.touch}</b> to ${a.verb || a.label.toLowerCase()}`)]) + '. Gamepads and mice work too — see Controls.';
    if (c.device === 'gamepad' && c.rexy) return list([`Rexy Wheels to ${L}`, ...actions.map(a => `<b>button ${c.pads[a.id]}</b> to ${a.verb || a.label.toLowerCase()}`)]) + '.';
    if (c.device === 'gamepad') return list([`Stick to ${L}`, ...actions.map(a => `<b>${padName(c.pads[a.id])}</b> to ${a.verb || a.label.toLowerCase()}`), '<b>Start</b> to pause']) + '.';
    if (c.device === 'mouse') return list([`${opt.mouseWord || 'Mouse'} to ${L}`, ...actions.map(a => {
      const m = c.mouse[a.id] != null ? `<b>${MOUSE_NAMES[c.mouse[a.id]].replace('Left click', 'click').replace(' click', '-click').toLowerCase()}</b> or ` : '';
      return `${m}<b>${keyName(c.keys[a.id])}</b> to ${a.verb || a.label.toLowerCase()}`;
    })]) + '.';
    return list([['u', 'l', 'd', 'r'].map(n => `<b>${keyName(c.keys[n])}</b>`).join('') + ` to ${L}`, ...actions.map(a => `<b>${keyName(c.keys[a.id])}</b> to ${a.verb || a.label.toLowerCase()}`)]) + '.';
  }

  function menu() {
    setState('menu');
    const extra = opt.menuExtra ? opt.menuExtra() : '';
    const lines = (opt.howTo ? opt.howTo() : []).map(([icon, html]) => `<li data-i="${icon}">${html}</li>`);
    lines.splice(opt.controlsLineAt ?? 1, 0, `<li data-i="🎮">${howToControl()}</li>`);
    const modes = `<div class="rxp-modes modes">${maxP === 2 ? '<button data-m="1">1 Player</button><button data-m="2">2 Players</button>' : '<button data-m="1">Play</button>'}<span class="rxp-break"></span><button class="ghost" data-m="c">🎮 Controls</button>${exitOn('menu') ? EXIT_BTN : ''}</div>`;
    const keys = `<div class="rxp-keys keys">${maxP === 2 ? `<span class="p1">P1</span> ${ctlSummary(0)} &nbsp; <span class="p2">P2</span> ${ctlSummary(1)}` : ctlSummary(0)}</div>`;
    showCard(`<div class="rxp-menuhead menuhead">
      ${opt.arcadeLogo ? `<img class="rxp-rexy" src="${opt.arcadeLogo}" alt="Rexy Arcade"><div class="rxp-presents">presents</div>` : ''}
      ${opt.logo ? `<img class="rxp-gamelogo" src="${opt.logo}" alt="${opt.title}">` : `<div class="rxp-title">${opt.title}</div>`}
      ${opt.headArt || ''}
      </div>
      ${extra}
      ${opt.modesFirst ? modes + keys : ''}
      <ul>${lines.join('')}</ul>
      ${opt.modesFirst ? '' : modes + keys}
      ${isIPhone && !standalone ? '<div class="rxp-keys keys tip">📱 For full screen on iPhone: tap <b>Share</b> → <b>Add to Home Screen</b>, then play from the icon.</div>' : ''}
      <div class="rxp-credits credits">Developed by <b>Rexy Gaming</b> · <a href="https://www.rexygaming.com" target="_blank" rel="noopener">www.rexygaming.com</a><br>Game design by <b>${opt.designer}</b></div>`,
      m => m === 'c' ? controlsMenu('menu') : m === '1' || m === '2' ? start(+m) : m === 'x' ? exitGame() : opt.onMenu && opt.onMenu(m));
    refreshDevices();
  }

  // full screen where the browser allows it (Android, iPad). iPhone Safari doesn't, so iPhone players get an Add to Home Screen tip.
  function goFullscreen() {
    if (!isTouch || standalone) return;
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
    try { const pr = f.call(el, { navigationUI: 'hide' }); if (pr && pr.then) pr.then(() => { if (twoP && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); } catch (e) {}
  }
  function lockPointer() {
    if (mousePlayer() === undefined || mouseLockFailed || !canvas) return;
    if (!canvas.requestPointerLock) { mouseLockFailed = true; return; }   // e.g. iPhone/iPad: fall back to drag-to-aim
    const plain = () => { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { mouseLockFailed = true; }); } catch (e) { mouseLockFailed = true; } };
    if (!opt.rawMouse) return plain();
    // raw counts, without the operating system's pointer acceleration (Rexy Wheels feel smoothed otherwise).
    // Not every browser supports it, so fall back to a plain lock.
    try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p && p.then) p.then(null, plain); } catch (e) { plain(); }
  }
  function clearInput() {
    keys.clear(); mouseBtns.clear(); mDrag = null;
    for (let i = 0; i < 2; i++) { pressQ[i].clear(); look[i].x = look[i].y = 0; latched[i] = {}; touchHeld[i] = {}; stickV[i].x = stickV[i].y = 0; stickRate[i].x = stickRate[i].y = 0; held[i] = 0; }
    panes.forEach(p => { p.querySelector('.rxp-knob').style.transform = ''; });
  }
  function start(n) {
    twoP = n === 2 && maxP === 2;
    goFullscreen(); clearInput(); refreshDevices();
    hideCard(); setState('play');
    opt.onStart && opt.onStart(n);
    lockPointer();
    dispatchEvent(new Event('resize'));
  }
  function pause() {
    if (state !== 'play') return; setState('paused');
    keys.clear(); mouseBtns.clear(); mDrag = null;
    showCard(`<h2>Paused</h2>${opt.pauseInfo ? `<div class="sub">${opt.pauseInfo()}</div>` : ''}
      <div class="rxp-modes modes"><button data-m="r">Resume</button><button class="ghost" data-m="c">🎮 Controls</button>${opt.quit !== false ? '<button class="ghost" data-m="q">Quit</button>' : ''}${exitOn('pause') ? EXIT_BTN : ''}${opt.pauseExtra ? opt.pauseExtra() : ''}</div>`,
      m => m === 'c' ? controlsMenu('pause') : m === 'q' ? quit() : m === 'x' ? exitGame() : m === 'r' || !opt.onMenu ? resume() : opt.onMenu(m));
    opt.onPause && opt.onPause();
  }
  // ← Exit to arcade: opt.exitButton true (default) = title + pause cards, 'pause' = pause card only, false = never
  const EXIT_BTN = '<button class="ghost" data-m="x">← Exit to arcade</button>';
  const exitOn = where => inArcade() && (opt.exitButton ?? true) !== false && (opt.exitButton === 'pause' ? where === 'pause' : true);
  function exitGame() { if (document.exitPointerLock) document.exitPointerLock(); opt.onExit ? opt.onExit() : exitToArcade(); }
  function resume() { hideCard(); setState('play'); refreshDevices(); lockPointer(); opt.onResume && opt.onResume(); }
  function quit() { setState('menu'); if (document.exitPointerLock) document.exitPointerLock(); opt.onQuit ? opt.onQuit() : menu(); }
  // the game calls this when a round finishes; it then shows its own results with rp.showCard(...)
  function end() { if (state !== 'play') return; setState('over'); if (document.exitPointerLock) document.exitPointerLock(); }

  // ---------------- input: mouse ----------------
  const fromTouch = () => performance.now() - lastTouchT < 800;   // ignore the fake mouse events a tap makes
  // Movement is added up over the frame and handed to the game once, in poll().
  // A single raw event can be a pointer warp rather than a hand, though: the
  // cursor hitting a screen edge, or the lock re-engaging, arrives as one
  // impossible delta. Only the game knows what counts as impossible in its own
  // world, so a move-mode game can pass `moveFilter(dx, dy, i)` and vet each raw
  // event before it is summed — return the delta to use, or nothing to drop it.
  // Without a filter nothing changes.
  const rawMove = (i, dx, dy) => {
    if (opt.moveFilter) { const q = opt.moveFilter(dx, dy, i); if (!q) return; dx = q[0]; dy = q[1]; }
    look[i].x += dx; look[i].y += dy;
  };
  document.addEventListener('mousemove', e => {
    if (state !== 'play') return;
    const i = mousePlayer(); if (i === undefined) return;
    if (document.pointerLockElement === canvas) rawMove(i, e.movementX * opt.mouseSens, e.movementY * opt.mouseSens);
    else if (mDrag && !fromTouch()) { rawMove(i, e.movementX * opt.mouseSens * opt.dragMouseGain, e.movementY * opt.mouseSens * opt.dragMouseGain); mDrag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); }
  });
  document.addEventListener('mousedown', e => {
    if (binding && binding.group === 'mouse') { e.preventDefault(); setBind(e.button); return; }
    if (e.target !== canvas || state !== 'play' || fromTouch()) return;
    const i = mousePlayer(); if (i === undefined) return;
    const c = CFG.p[i];
    const locked = document.pointerLockElement === canvas;
    if (!locked) {
      // no lock (yet): ask for one, and meanwhile drag to move / aim. The click that asks for the lock never fires.
      const asking = !mouseLockFailed; if (asking) lockPointer();
      mDrag = { t: performance.now(), moved: 0, btn: e.button, asking };
      if (asking) return;
    }
    mouseBtns.add(e.button);
    const act = actions.find(a => c.mouse[a.id] === e.button); if (!act) return;
    if (locked || act !== A0) pressQ[i].add(act.id);   // without a lock the main button fires on a click without dragging (on mouseup)
  }, true);
  addEventListener('mouseup', e => {
    mouseBtns.delete(e.button);
    const i = mousePlayer();
    if (mDrag && e.button === mDrag.btn) {
      if (i !== undefined && !mDrag.asking && A0.id && e.button === CFG.p[i].mouse[A0.id] && mDrag.moved < 8 && performance.now() - mDrag.t < 350) pressQ[i].add(A0.id);
      mDrag = null;
    }
  });

  addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && mousePlayer() !== undefined) { mouseBtns.clear(); pause(); } });

  // ---------------- input: keyboard ----------------
  document.addEventListener('keydown', e => {
    if (binding) { e.preventDefault(); if (e.code === 'Escape') { binding = null; controlsMenu(); } else if (binding.group === 'keys') setBind(e.code); return; }
    if (e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'paused') resume(); return; }
    if (['Space', 'Comma', 'Slash', 'Quote', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (state !== 'play' || e.repeat) return;
    let hit = false;
    for (let i = 0; i < count(); i++) {
      const c = CFG.p[i]; if (c.device !== 'keyboard' && c.device !== 'mouse') continue;
      for (const a of actions) if (e.code === c.keys[a.id]) { pressQ[i].add(a.id); hit = true; }
    }
    if (!hit && A0.id && e.code === 'Space' && ['keyboard', 'mouse'].includes(CFG.p[0].device)) pressQ[0].add(A0.id);   // Space also does P1's main button
  });
  document.addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); mouseBtns.clear(); mDrag = null; pause(); });   // Steam overlay, alt-tab etc. pause the game
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---------------- input: touch ----------------
  // drag on your own side of the screen to aim (several fingers at once is fine)
  function touchOwner(x) {
    const tp = [0, 1].slice(0, count()).filter(i => devOf(i) === 'touch');
    if (!twoP) return tp.length ? tp[0] : undefined;
    const side = x < innerWidth / 2 ? 0 : 1;
    return tp.includes(side) ? side : undefined;
  }
  if (canvas) {
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      lastTouchT = performance.now();
      const i = touchOwner(e.clientX);
      if (i !== undefined) touches.set(e.pointerId, { i, x: e.clientX, y: e.clientY });
    });
    canvas.addEventListener('pointermove', e => {
      const t = touches.get(e.pointerId); if (!t) return;
      lastTouchT = performance.now();
      if (state === 'play') { look[t.i].x += (e.clientX - t.x) * opt.dragSens; look[t.i].y += (e.clientY - t.y) * opt.dragSens; }
      t.x = e.clientX; t.y = e.clientY;
    });
    for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => touches.delete(e.pointerId));
  }
  pauseBtn.addEventListener('pointerdown', e => { e.preventDefault(); pause(); });
  panes.forEach((pane, i) => {
    // on-screen buttons: the first is the big one; latching ones (like AIM) tap on, tap off
    pane.querySelectorAll('.rxp-tb').forEach(b => {
      const a = actions.find(x => x.id === b.dataset.act);
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); lastTouchT = performance.now();
        if (state !== 'play') return;
        if (a.latch) { latched[i][a.id] = !latched[i][a.id]; b.classList.toggle('on', latched[i][a.id]); }
        else { pressQ[i].add(a.id); touchHeld[i][a.id] = true; }
      });
      const up = () => { touchHeld[i][a.id] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    // joystick: thumb on the stick, aim speed follows how far it's pushed
    const st = pane.querySelector('.rxp-stick'), knob = pane.querySelector('.rxp-knob'); let sid = null;
    const setKnob = e => {
      const r = st.getBoundingClientRect(), R = r.width / 2, max = R * 0.78;   // plenty of travel for fine control
      let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; stickV[i].x = dx / max; stickV[i].y = dy / max;
    };
    const release = e => { if (e.pointerId !== sid) return; sid = null; stickV[i].x = stickV[i].y = 0; knob.style.transform = ''; };
    st.addEventListener('pointerdown', e => { e.preventDefault(); lastTouchT = performance.now(); sid = e.pointerId; try { st.setPointerCapture(sid); } catch (err) {} setKnob(e); });
    st.addEventListener('pointermove', e => { if (e.pointerId === sid) { lastTouchT = performance.now(); setKnob(e); } });
    st.addEventListener('pointerup', release); st.addEventListener('pointercancel', release);
  });

  // ---------------- input: gamepads connecting ----------------
  addEventListener('gamepadconnected', () => {
    // the first time a pad shows up for someone who has never set their controls (e.g. a Steam Deck), player 1 uses it
    let saved = true; try { saved = !!localStorage.getItem(opt.storageKey); } catch (e) {}
    if (!saved && (CFG.p[0].device === 'mouse' || CFG.p[0].device === 'touch')) { CFG.p[0].device = 'gamepad'; CFG.p[0].pad = -1; refreshDevices(); if (state === 'menu') menu(); }
    if (state === 'controls') controlsMenu();
  });
  addEventListener('gamepaddisconnected', () => { if (state === 'controls') controlsMenu(); });

  // =====================================================================
  //  poll(dt) — call once every frame (menus too). Returns one entry per player in play:
  //   { i, device, aim: {x, y}, pressed: {action: true}, held: {action: true} }
  //   aim is how far to turn this frame, in radians (x right, y down). Multiply by your zoom factor
  //   (e.g. fov / 70) if you have one, then clamp pitch yourself.
  // =====================================================================
  function poll(dt) {
    const out = [];
    const pads = connectedPads();
    document.body.classList.toggle('rxp-playing', state === 'play');   // touch controls + pause button only show in play
    if (nulling && state === 'controls') {   // Null drift: watch the bound axes for a second and keep the biggest wobble
      const c = CFG.p[nulling.i];
      for (const pad of padsFor(c)) for (const n of ['x', 'y']) { const k = c.axes[n]; if (k != null) nulling.max[n] = Math.max(nulling.max[n], Math.abs(pad.axes[k] || 0)); }
      if (performance.now() - nulling.t0 > 1000) {
        const band = v => Math.min(0.9, Math.ceil(v * 1000 - 1e-6) / 1000);   // ± the biggest reading it gave at rest (Rob: 0.12 seen → ±0.12)
        c.axes.dz = { x: band(nulling.max.x), y: band(nulling.max.y) };
        nulling = null; saveCfg(); controlsMenu();
      }
    }
    if (state === 'controls') for (const pad of pads) {   // live readout, so you can see which axis a wheel or stick moves
      const el = card.querySelector(`.rxp-live[data-p="${pad.index}"]`); if (!el) continue;
      const down = pad.buttons.map((x, k) => x.pressed ? k : -1).filter(k => k >= 0);
      el.textContent = 'axes ' + pad.axes.map((v, k) => k + ':' + v.toFixed(2)).join('  ') + (down.length ? '   buttons ' + down.join(' ') : '');
    }
    // remapping: catch a pad button / trigger
    for (const pad of pads) {
      if (binding && binding.group === 'axes' && (CFG.p[binding.i].pad === -1 || pad.index === CFG.p[binding.i].pad)) {
        // listening for an axis: whichever axis has moved furthest from where it sat when the button was clicked
        // (turn a Rexy Wheel, push a stick). Buttons don't count here.
        const rest = (binding.rest || {})[pad.index] || pad.axes.map(() => 0);
        let best = -1, bv = 0.25;
        pad.axes.forEach((v, k) => { let d = Math.abs(v - (rest[k] ?? 0)); if (d > 1) d = 2 - d; if (d > bv) { bv = d; best = k; } });   // d > 1: the axis wrapped round
        if (best >= 0) { setBind(best); continue; }
      }
      if (binding && (binding.group === 'pads' || binding.group === 'pdirs') && (CFG.p[binding.i].pad === -1 || pad.index === CFG.p[binding.i].pad)) {
        const b = pad.buttons.findIndex((x, i) => x.pressed && !padPrev[pad.index + ':' + i]);
        if (b >= 0) { setBind(b); continue; }
        const rest = (binding.rest || {})[pad.index] || pad.axes.map(() => 0);   // an axis that's moved well away from where it rested (a trigger, usually)
        const a = pad.axes.findIndex((v, k) => Math.abs(v - (rest[k] ?? 0)) > 0.6);
        if (a >= 0) { setBind('a' + a + (pad.axes[a] - (rest[a] ?? 0) > 0 ? '+' : '-')); continue; }
      }
    }
    if (state === 'play') {
      for (let i = 0; i < count(); i++) {
        const c = CFG.p[i], aim = { x: look[i].x, y: look[i].y }, pressed = {}, hold = {}, value = {}, stick = { x: 0, y: 0 };
        look[i].x = look[i].y = 0;
        for (const id of pressQ[i]) pressed[id] = true;
        pressQ[i].clear();
        if (c.device === 'gamepad') {
          let st = [0, 0], bx = 0, by = 0;   // the stick that's pushed furthest, and the direction buttons, across the pad(s) this player uses
          for (const pad of padsFor(c)) {
            for (const which of c.stick === 'any' ? ['left', 'right'] : c.stick === 'buttons' || c.stick === 'axes' ? [] : [c.stick]) {
              const [ax, ay] = stickAxes(pad, which), v = [pad.axes[ax] || 0, pad.axes[ay] || 0];
              if (Math.hypot(...v) > Math.hypot(...st)) st = v;
            }
            if (c.stick !== 'right') {   // the D-pad sits on the left half of the pad, so it counts with the left stick too
              // a direction on an axis the player has bound (some pads put the D-pad on axes 6/7) belongs to the axis instead
              const bound = b => { const r = resolvePad(pad, b), m = /^a(\d+)/.exec(typeof r === 'string' ? r : ''); return c.stick === 'axes' && m && (+m[1] === c.axes.x || +m[1] === c.axes.y); };
              const dv = b => !bound(b) && padVal(pad, b) ? 1 : 0, d = c.pdirs;
              bx = bx || dv(d.r) - dv(d.l);
              by = by || dv(d.d) - dv(d.u);
            }
            for (const a of actions) { if (padPressed(pad, c.pads[a.id])) pressed[a.id] = true; if (padVal(pad, c.pads[a.id])) hold[a.id] = true; value[a.id] = Math.max(value[a.id] || 0, padAnalog(pad, c.pads[a.id])); }
            if (padPressed(pad, 'START')) setTimeout(pause, 0);
          }
          if (c.stick === 'axes') {   // two axes the player bound (e.g. Rexy Wheels in joystick mode): read straight, minus the measured drift
            const dz = c.axes.dz || {}, clean = (v, b = 0) => Math.abs(v) <= b ? 0 : Math.sign(v) * (Math.abs(v) - b) / (1 - b);   // no jump past the band
            let wv = [0, 0];
            for (const pad of padsFor(c)) {
              const v = ['x', 'y'].map(n => { const k = c.axes[n]; return k == null ? 0 : clean(Math.max(-1, Math.min(1, pad.axes[k] || 0)), dz[n]); });
              if (Math.hypot(...v) > Math.hypot(...wv)) wv = v;
            }
            const k = c.rexy ? opt.rexySpeed : 1;
            stick.x = wv[0]; stick.y = wv[1];
            aim.x += wv[0] * k * opt.lookSpeed * dt; aim.y += wv[1] * k * opt.lookSpeed * dt;
          } else {
            stick.x = deadzone(st[0]); stick.y = deadzone(st[1]);
            aim.x += stick.x * opt.lookSpeed * dt; aim.y += stick.y * opt.lookSpeed * dt;
          }
          // direction buttons (D-pad by default) behave like keys: slow at first for fine control, then build up
          held[i] = (bx || by) ? held[i] + dt : 0;
          if (bx || by) {
            const sp = opt.keySpeed[0] + Math.min(1, held[i] / 0.7) * (opt.keySpeed[1] - opt.keySpeed[0]);
            aim.x += bx * sp * dt; aim.y += by * sp * dt;
            if (!stick.x && !stick.y) { stick.x = bx; stick.y = by; }
          }
        } else if (c.device === 'touch') {
          if (c.touch !== 'drag') {
            // speed follows how far the knob is pushed, on a smooth curve (slow near the middle, no sudden jump at the rim),
            // and eases towards the new speed rather than snapping to it
            const v = stickV[i], m = Math.min(1, Math.hypot(v.x, v.y)), DZ = 0.08;
            let tx = 0, ty = 0;
            if (m > DZ) { const k = Math.pow((m - DZ) / (1 - DZ), 1.8) / m; tx = v.x * k; ty = v.y * k; }
            stick.x = tx; stick.y = ty;
            const sr = stickRate[i], ease = 1 - Math.exp(-dt * 9);
            sr.x += (tx - sr.x) * ease; sr.y += (ty - sr.y) * ease;
            if (Math.abs(sr.x) + Math.abs(sr.y) > 1e-4) { aim.x += sr.x * opt.touchSpeed * dt; aim.y += sr.y * opt.touchSpeed * dt; }
          }
          for (const a of actions) if (latched[i][a.id] || touchHeld[i][a.id]) hold[a.id] = true;
        } else {   // keyboard aim works for the mouse player too
          const k = c.keys;
          const kx = (keys.has(k.r) ? 1 : 0) - (keys.has(k.l) ? 1 : 0), ky = (keys.has(k.d) ? 1 : 0) - (keys.has(k.u) ? 1 : 0);
          held[i] = (kx || ky) ? held[i] + dt : 0;
          stick.x = kx; stick.y = ky;
          if (kx || ky) { const sp = opt.keySpeed[0] + Math.min(1, held[i] / 0.7) * (opt.keySpeed[1] - opt.keySpeed[0]); aim.x += kx * sp * dt; aim.y += ky * sp * dt; }   // slow at first for fine aim
          for (const a of actions) if (keys.has(k[a.id]) || (c.device === 'mouse' && c.mouse[a.id] != null && mouseBtns.has(c.mouse[a.id]))) hold[a.id] = true;
          if (c.device === 'mouse' && i === 0 && A0.id && keys.has('Space')) hold[A0.id] = true;
        }
        for (const id in pressed) hold[id] = true;
        if (c.device !== 'gamepad') for (const a of actions) value[a.id] = hold[a.id] ? 1 : 0;   // keys, mouse, touch: on or off (pads keep how far they're pulled)
        const k = sensOf(c); aim.x *= k; aim.y *= k;
        for (const v of [aim, stick]) {
          if (c.swap) [v.x, v.y] = [v.y, v.x];
          if (c.invX) v.x = -v.x;
          if (c.invY) v.y = -v.y;
        }
        // aim / move: how far to turn (aim mode, radians) or move (move mode, pixels) this frame
        // stick: where the stick / keys / touch stick are pushed right now, -1..1
        // value: each button 0..1 (how far a trigger is pulled), pressed: went down this frame, held: down now
        out.push({ i, device: c.device, aim, move: aim, stick, pressed, held: hold, value });
      }
    }
    // Start resumes from pause (checked after play, so the same press can't resume and pause again).
    // A presses the highlighted button instead (menu navigation).
    if (state === 'paused' && pads.some(pad => padPressed(pad, 'START'))) resume();
    // end of frame: remember what was held
    for (const pad of pads) {
      pad.buttons.forEach((x, i) => padPrev[pad.index + ':' + i] = !!x.pressed);
      pad.axes.forEach((v, a) => { padPrev[pad.index + ':a' + a + '+'] = v > 0.5; padPrev[pad.index + ':a' + a + '-'] = v < -0.5; });
    }
    return out;
  }

  // =====================================================================
  //  CONTROLS MENU
  // =====================================================================
  let ctlBack = 'menu', ctlNote = '';
  const sharedText = () => ['P1 left stick', ...actions.map(a => `<kbd>${padName(a.shared[0])}</kbd> ${a.label.toLowerCase()}`)].join(', ') + ' · ' + ['P2 right stick', ...actions.map(a => `<kbd>${padName(a.shared[1])}</kbd> ${a.label.toLowerCase()}`)].join(', ');
  function controlsMenu(back) {
    if (back) ctlBack = back;
    setState('controls');
    const pads = connectedPads();
    const devBtns = i => [...DEVICES(), 'rexy'].map(d => `<button class="seg ${devKey(CFG.p[i]) === d ? 'on' : ''}" data-a="dev" data-i="${i}" data-v="${d}">${DEV_LABEL[d]}</button>`).join('');
    const cell = (i, group, name, label) => {
      const on = binding && binding.i === i && binding.group === group && binding.name === name;
      return `<button class="bind ${on ? 'listen' : ''}" data-a="bind" data-i="${i}" data-g="${group}" data-n="${name}">${on ? (group === 'keys' ? 'press a key…' : group === 'mouse' ? 'click a button…' : group === 'axes' ? 'listening… turn the wheel / move the stick' : 'press a button…') : label}</button>`;
    };
    const L = opt.stickLabel;
    const rows = i => {
      const c = CFG.p[i], r = (t, html) => `<tr><td>${t}</td><td>${html}</td></tr>`;
      if (c.device === 'touch') return r(L, ['stick', 'drag'].map(m => `<button class="seg sm ${(c.touch || 'stick') === m ? 'on' : ''}" data-a="tmode" data-i="${i}" data-v="${m}">${m === 'stick' ? '🕹️ Thumb stick' : '👆 Drag screen'}</button>`).join(''))
        + actions.filter(a => a.touch).map(a => r(a.label, `<b>${a.touch}</b> button${a.latch ? ' — tap on, tap off' : ''}`)).join('');
      if (c.device === 'gamepad') {
        const opts = `<option value="-1" ${c.pad === -1 ? 'selected' : ''}>Any pad</option>` + pads.map(p => `<option value="${p.index}" ${p.index === c.pad ? 'selected' : ''}>Pad ${p.index + 1} · ${p.id.slice(0, 22)}</option>`).join('');
        return r('Gamepad', `<select data-a="pad" data-i="${i}">${opts}</select>`)
          + r(L, ['left', 'right', 'buttons', 'axes', 'any'].map(s => `<button class="seg sm ${c.stick === s ? 'on' : ''}" data-a="stick" data-i="${i}" data-v="${s}">${{ left: 'L stick', right: 'R stick', buttons: 'Buttons', axes: 'Bound axes', any: 'Any' }[s]}</button>`).join(''))
          // any two axes, bound by listening: click, then turn the wheel (or move the stick) for that direction
          + r(`${L} ↔ axis`, cell(i, 'axes', 'x', c.axes.x == null ? 'click, then turn' : 'Axis ' + c.axes.x))
          + r(`${L} ↕ axis`, cell(i, 'axes', 'y', c.axes.y == null ? 'click, then turn' : 'Axis ' + c.axes.y))
          // Null drift: some controllers (Rexy Wheels) read a hair off zero at rest. Measure it with the wheels still, then ignore that much
          + (c.stick === 'axes' ? r('Null drift', `<button class="bind ${nulling && nulling.i === i ? 'listen' : ''}" data-a="null" data-i="${i}">${nulling && nulling.i === i ? 'keep it still…' : '⊘ Null drift'}</button> <small>±${(c.axes.dz?.x ?? 0).toFixed(3)} / ±${(c.axes.dz?.y ?? 0).toFixed(3)}</small>`) : '')
          + (c.stick !== 'right' ? [['u', 'up'], ['d', 'down'], ['l', 'left'], ['r', 'right']].map(([n, t]) => r(`${L} ${t} (button)`, cell(i, 'pdirs', n, padName(c.pdirs[n])))).join('') : '')
          + actions.map(a => r(a.label, cell(i, 'pads', a.id, c.rexy && typeof c.pads[a.id] === 'number' ? 'Button ' + c.pads[a.id] : padName(c.pads[a.id])))).join('');
      }
      let h = '';
      if (c.device === 'mouse') h += r(L, 'Mouse') + actions.filter(a => c.mouse[a.id] != null).map(a => r(a.label + ' (mouse)', cell(i, 'mouse', a.id, MOUSE_NAMES[c.mouse[a.id]]))).join('');
      for (const [n, t] of [['u', L + ' up'], ['d', L + ' down'], ['l', L + ' left'], ['r', L + ' right'], ...actions.map(a => [a.id, a.label])])
        h += r(c.device === 'mouse' ? t + ' (key)' : t, cell(i, 'keys', n, keyName(c.keys[n])));
      return h;
    };
    // turn the movement round for any device: e.g. a Rexy Wheel fitted the other way, or upside-down aiming
    const moveRow = i => `<tr><td>Movement</td><td>${[['invX', '↔ Flip'], ['invY', '↕ Flip'], ['swap', '⤡ Swap']].map(([k, t]) => `<button class="seg sm ${CFG.p[i][k] ? 'on' : ''}" data-a="mv" data-i="${i}" data-v="${k}">${t}</button>`).join(' ')}</td></tr>`;
    const sensRow = i => !opt.sensitivity ? '' : `<tr><td>Sensitivity <small>(${DEV_LABEL[devKey(CFG.p[i])].split(' ').slice(1).join(' ').replace(' (joystick)', '')})</small></td><td><button class="seg sm" data-a="sens" data-i="${i}" data-v="-1">−</button> <b class="sensv">${sensOf(CFG.p[i]).toFixed(2)}</b> <button class="seg sm" data-a="sens" data-i="${i}" data-v="1">+</button></td></tr>`;
    const col = i => `<div class="ctlcol"><div class="ctlhead"><span class="p${i + 1}">P${i + 1}</span>${i ? ' <small>(2-player games)</small>' : ''}</div>
      <div class="segs">${devBtns(i)}</div><table>${rows(i)}${sensRow(i)}${moveRow(i)}</table></div>`;
    const seen = pads.length ? pads.map(p => `Pad ${p.index + 1}: ${p.id.slice(0, 40)} <small>(${layoutOf(p)} layout)</small><br><small class="rxp-live" data-p="${p.index}"></small>`).join('<br>')
      : '<span class="warn">none yet — press any button on your pad. On Steam Deck desktop mode, Steam may be turning the controls into mouse + keyboard instead.</span>';
    const oneSharedPad = maxP === 2 && (opt.sharedPad === true || (opt.sharedPad !== false && deckPad()));   // only on a game deck (or a game that says so)
    card.innerHTML = `<h2>Controls <small style="font-size:11px;opacity:.5">kit ${KIT_VERSION}</small></h2>
      ${ctlNote ? `<div class="ctlnote">${ctlNote}</div>` : ''}
      <div class="rxp-keys keys padsSeen">🎮 <b>Gamepads seen:</b> ${seen}</div>
      <div class="ctl">${col(0)}${maxP === 2 ? col(1) : ''}</div>
      ${opt.controlsExtra ? opt.controlsExtra() : ''}
      <div class="rxp-modes modes">${oneSharedPad ? '<button class="ghost" data-a="shared">🎮 One pad, two players</button>' : ''}<button class="ghost" data-a="reset">Reset</button><button data-a="done">Done</button></div>
      ${oneSharedPad ? `<div class="rxp-keys keys"><b>One pad, two players</b> (e.g. Steam Deck): ${sharedText()}.` : '<div class="rxp-keys keys">'}
        If a trigger doesn't respond, click its button above and pull the trigger to set it.
        For a <b>Rexy Wheel in joystick mode</b> (or any unusual controller), pick 🎮 Pad, click <b>${L} ↔ axis</b> and turn the wheel, then the same for ↕.</div>
      <div class="rxp-keys keys">Click a button, then press the new key, mouse button or pad button. <kbd>Esc</kbd> cancels.
        On a phone or tablet, a mouse that can't lock its cursor drags to aim and clicks to fire.</div>
      <div class="rxp-keys keys rexy">With <b>Rexy devices</b> use mouse mode for 1 player and joystick mode for 2 player games.</div>`;
    card.classList.remove('menu');
    overlay.classList.remove('hide', 'docked');
  }
  function setBind(v) {
    const { i, group, name } = binding, c = CFG.p[i];
    if (group === 'keys') for (const o of CFG.p) for (const k in o.keys) if (o.keys[k] === v) o.keys[k] = '';   // a key does one job
    c[group][name] = v;
    if (group === 'axes') c.stick = 'axes';   // binding an axis switches this player over to it
    binding = null; saveCfg(); controlsMenu();
  }
  card.addEventListener('click', e => {
    if (state !== 'controls') return;
    const b = e.target.closest('[data-a]'); if (!b) return;
    const i = +b.dataset.i, a = b.dataset.a;
    if (a === 'dev' && b.dataset.v === 'rexy') {   // 🎡 Rexy Wheels in joystick mode: the whole setup in one click
      const c = CFG.p[i], ps = connectedPads(), [ax, ay] = opt.rexyAxes, d = DEFAULT_CFG().p[i];
      const pad = ps.length ? ps[Math.min(i, ps.length - 1)].index : (maxP === 2 ? i : -1);
      Object.assign(c, { device: 'gamepad', rexy: true, pad, stick: 'axes', axes: { x: ax, y: ay, dz: (c.axes && c.axes.dz) || { x: 0, y: 0 } },
        pads: { ...d.pads, ...Object.fromEntries(actions.slice(0, opt.rexyButtons.length).map((x, k) => [x.id, opt.rexyButtons[k]])) } });
    }
    else if (a === 'dev') {
      const d = b.dataset.v;
      if (CFG.p[i].rexy) { const dd = DEFAULT_CFG().p[i]; Object.assign(CFG.p[i], { rexy: false, stick: dd.stick, pads: dd.pads }); }   // leaving the Rexy preset: back to a normal pad
      CFG.p[i].device = d;
      if (d === 'mouse') { const o = CFG.p[1 - i]; if (o.device === 'mouse') o.device = canTouch ? 'touch' : 'keyboard'; }   // one mouse, one player
      if (d === 'gamepad') { const ps = connectedPads(); if (CFG.p[i].pad !== -1 && ps.length && !ps.some(p => p.index === CFG.p[i].pad)) CFG.p[i].pad = ps[Math.min(i, ps.length - 1)].index; }
    }
    else if (a === 'stick') CFG.p[i].stick = b.dataset.v;
    else if (a === 'tmode') CFG.p[i].touch = b.dataset.v;
    else if (a === 'mv') CFG.p[i][b.dataset.v] = !CFG.p[i][b.dataset.v];
    else if (a === 'sens') {   // each device keeps its own: a mouse, a pad and the keys rarely want the same
      const c = CFG.p[i], SENS = [0.1, 0.15, 0.25, 0.35, 0.5, 0.7, 0.85, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5], cur = sensOf(c);
      let k = SENS.findIndex(v => v >= cur - 1e-6); if (k < 0) k = SENS.length - 1;
      c.sensBy = { ...c.sensBy, [devKey(c)]: SENS[Math.max(0, Math.min(SENS.length - 1, k + +b.dataset.v))] }; }
    else if (a === 'bind') {
      binding = { i, group: b.dataset.g, name: b.dataset.n }; e.stopPropagation();
      binding.rest = {}; for (const q of connectedPads()) binding.rest[q.index] = [...q.axes];   // where each pad's axes sit at rest
    }
    else if (a === 'shared') {   // one gamepad, two players: left half of the pad is P1, right half is P2
      Object.assign(CFG.p[0], { device: 'gamepad', rexy: false, pad: -1, stick: 'left', pads: Object.fromEntries(actions.map(x => [x.id, x.shared[0]])) });
      Object.assign(CFG.p[1], { device: 'gamepad', rexy: false, pad: -1, stick: 'right', pads: Object.fromEntries(actions.map(x => [x.id, x.shared[1]])) });
      ctlNote = '✓ Set: ' + sharedText().replace(/<\/?kbd>/g, '') + ', on whichever pad is connected.';
    }
    else if (a === 'reset') CFG = DEFAULT_CFG();
    else if (a === 'null') { nulling = { i, t0: performance.now(), max: { x: 0, y: 0 } }; }
    else if (a === 'done') { binding = null; nulling = null; ctlNote = ''; saveCfg(); refreshDevices(); if (ctlBack === 'pause') { setState('play'); pause(); } else menu(); return; }
    else if (opt.onControls) { opt.onControls(a, b); }   // the game's own rows (e.g. a Graphics row)
    saveCfg(); refreshDevices(); controlsMenu();
    if (a === 'shared') card.scrollTop = 0;   // show the confirmation and both players' new settings
  });
  card.addEventListener('change', e => { if (state === 'controls' && e.target.dataset.a === 'pad') { CFG.p[+e.target.dataset.i].pad = +e.target.value; saveCfg(); } });

  // =====================================================================
  //  GAMEPAD MENU NAVIGATION (Steam Deck Verified needs it)
  //   D-pad or left stick  move between buttons (a yellow ring shows where you are)
  //   A  press · B  back (Done in Controls, Resume when paused) · LB / RB  scroll a long card
  // =====================================================================
  startPadNav({ overlay, card, listening: () => !!card.querySelector('.bind.listen') });

  // ---------------- split screen ----------------
  // where to draw each player's view, in CSS pixels from the top-left (WebGL scissor wants y from the bottom: use h - y - vh)
  function viewport(i) {
    const w = innerWidth, h = innerHeight;
    if (!twoP) return { x: 0, y: 0, w, h };
    const half = Math.floor(w / 2);
    return i === 0 ? { x: 0, y: 0, w: half, h } : { x: half, y: 0, w: w - half, h };
  }

  refreshDevices();
  return {
    menu, start, pause, resume, end, quit, exit: exitGame, inArcade: inArcade(), showCard, hideCard, controlsMenu, poll, viewport, ctlSummary,
    pane: i => panes[i],
    get state() { return state; }, set state(s) { setState(s); },
    get twoP() { return twoP; }, get count() { return count(); }, mode: move ? 'move' : 'aim',
    get cfg() { return CFG; },
    device: i => devOf(i),
    isTouch, canTouch,
  };
}

// =====================================================================
//  pad menu navigation (from Pea Shooter's padnav.js)
// =====================================================================
function startPadNav({ overlay, card, listening }) {
  let cur = null, curKey = '', curPos = null, usingPad = false, cardName = '';
  const held = {}, nextRepeat = {};
  const menuOpen = () => !overlay.classList.contains('hide') && getComputedStyle(overlay).display !== 'none';
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const targets = () => [...card.querySelectorAll('button, select')].filter(el => !el.disabled && visible(el));
  const keyOf = el => [el.tagName, el.dataset.a, el.dataset.m, el.dataset.i, el.dataset.v, el.dataset.g, el.dataset.n].join('|');
  const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  function focus(el) {
    if (cur && cur !== el) cur.classList.remove('padfocus');
    cur = el; if (!el) return;
    curKey = keyOf(el); curPos = centre(el);
    if (usingPad) el.classList.add('padfocus');
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function current() {
    const h = card.querySelector('h2, .rxp-menuhead'), name = h ? h.className + h.textContent : '';
    if (name !== cardName) { cardName = name; if (cur) cur.classList.remove('padfocus'); cur = null; curKey = ''; curPos = null; }
    if (cur && cur.isConnected && visible(cur)) return cur;
    const all = targets(); if (!all.length) return null;
    let el = all.find(t => keyOf(t) === curKey);
    if (!el && card.querySelector('.ctl') && !curKey) el = all[0];   // Controls: start at the top
    if (!el && curPos) el = all.reduce((b, t) => { const c = centre(t), d = Math.hypot(c.x - curPos.x, c.y - curPos.y); return d < b.d ? { el: t, d } : b; }, { el: null, d: 1e9 }).el;
    if (!el) el = all.find(t => !t.classList.contains('ghost') && t.closest('.rxp-modes')) || all.find(t => t.closest('.rxp-modes')) || all[0];
    focus(el);
    return el;
  }
  function move(dx, dy) {
    const from = current(); if (!from) return;
    const a = centre(from);
    let best = null, bestScore = 1e9;
    for (const t of targets()) {
      if (t === from) continue;
      const c = centre(t), along = (c.x - a.x) * dx + (c.y - a.y) * dy, across = Math.abs((c.x - a.x) * dy) + Math.abs((c.y - a.y) * dx);
      if (along <= 4) continue;
      const score = along + across * (dx ? 3 : 2);
      if (score < bestScore) { bestScore = score; best = t; }
    }
    if (best) focus(best);
  }
  const stepSelect = (el, d) => { el.selectedIndex = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + d)); el.dispatchEvent(new Event('change', { bubbles: true })); };
  function press(el) {
    if (!el) return;
    if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); return; }
    el.click();
  }
  function back() { const b = card.querySelector('[data-a="done"], [data-m="r"]'); if (b) { focus(b); press(b); } }
  function readPad(pad) {
    const btn = i => !!pad.buttons[i]?.pressed, ax = i => pad.axes[i] || 0;
    const std = pad.mapping === 'standard' || pad.axes.length < 8;
    return {
      up: (std ? btn(12) : ax(7) < -0.5) || ax(1) < -0.6,
      down: (std ? btn(13) : ax(7) > 0.5) || ax(1) > 0.6,
      left: (std ? btn(14) : ax(6) < -0.5) || ax(0) < -0.6,
      right: (std ? btn(15) : ax(6) > 0.5) || ax(0) > 0.6,
      a: btn(0), b: btn(1), lb: btn(4), rb: btn(5),
    };
  }
  function loop(t) {
    requestAnimationFrame(loop);
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const now = {};
    for (const p of pads) { const s = readPad(p); for (const k in s) now[k] = now[k] || s[k]; }
    const open = menuOpen() && !listening();
    for (const k of ['up', 'down', 'left', 'right', 'a', 'b', 'lb', 'rb']) {
      const down = !!now[k], fresh = down && !held[k];
      held[k] = down;
      if (!open || !down) continue;
      const repeat = !fresh && ['up', 'down', 'left', 'right', 'lb', 'rb'].includes(k) && t >= nextRepeat[k];
      if (!fresh && !repeat) continue;
      nextRepeat[k] = t + (fresh ? 380 : 130);
      if (!usingPad) { usingPad = true; if (cur) cur.classList.add('padfocus'); }
      // act just after this frame, so the game's own pad reading has already seen the press
      setTimeout(() => {
        if (!menuOpen() || listening()) return;
        if (k === 'up') move(0, -1); else if (k === 'down') move(0, 1);
        else if (k === 'left') { const el = current(); if (el && el.tagName === 'SELECT') stepSelect(el, -1); else move(-1, 0); }
        else if (k === 'right') { const el = current(); if (el && el.tagName === 'SELECT') stepSelect(el, 1); else move(1, 0); }
        else if (k === 'a') press(current());
        else if (k === 'b') back();
        else card.scrollBy({ top: (k === 'rb' ? 1 : -1) * card.clientHeight * 0.6, behavior: 'smooth' });
        if (cur && usingPad) cur.classList.add('padfocus');
      }, 0);
    }
    if (open && usingPad) { const el = current(); if (el && !el.classList.contains('padfocus')) el.classList.add('padfocus'); }
  }
  addEventListener('pointermove', e => { if (usingPad && (e.movementX || e.movementY)) { usingPad = false; if (cur) cur.classList.remove('padfocus'); } }, true);
  addEventListener('pointerdown', () => { if (usingPad) { usingPad = false; if (cur) cur.classList.remove('padfocus'); } }, true);
  requestAnimationFrame(loop);
}

// =====================================================================
//  look — Pea Shooter's card and touch controls. Every colour is a CSS variable, so a game can retheme it in its own
//  stylesheet:  :root{ --rxp-accent:#c0392b; --rxp-accent-dark:#7d2219; --rxp-head:#5a1a12; --rxp-card:#fff4ea; ... }
// =====================================================================
function injectStyle() {
  if (document.getElementById('rxp-style')) return;
  const css = `
:root{--rxp-accent:#4f9a2a;--rxp-accent-hi:#5bb032;--rxp-accent-dark:#2f6a17;--rxp-ink:#24401a;--rxp-title:#3f8a1e;--rxp-card:#fff8e6;--rxp-card-menu:#eaf3d6;
  --rxp-head:#2b571c;--rxp-head-hi:#3a6e26;--rxp-soft:#e9e2cc;--rxp-soft-edge:#c9bfa2;--rxp-scrim:rgba(18,30,12,.55);--rxp-p1:#4f9a2a;--rxp-p2:#d9a514;
  --rxp-knob1:radial-gradient(circle at 35% 30%,#eaffc0,#7cc63a 55%,#3f8a1e);--rxp-knob2:radial-gradient(circle at 35% 30%,#fffbd0,#f2c230 55%,#b58a0c);
  --rxp-btn1:radial-gradient(circle at 35% 30%,#b8f06e,#4c9c22);--rxp-btn2:radial-gradient(circle at 35% 30%,#fff3a0,#d9a514);--rxp-divider:#1d2a17;
  --rxp-font:Fredoka,system-ui,sans-serif;
  --sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px);--st:env(safe-area-inset-top,0px)}
#rxp-hud{position:fixed;inset:0;pointer-events:none;z-index:10;font-family:var(--rxp-font)}
body.rxp-two #rxp-hud::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:var(--rxp-divider)}
.rxp-pane{position:absolute;inset:0;overflow:hidden}
.rxp-pane[data-i="1"]{display:none}
body.rxp-two .rxp-pane[data-i="0"]{right:50%}
body.rxp-two .rxp-pane[data-i="1"]{display:block;left:50%}
#rxp-pausebtn{display:none;position:absolute;top:calc(14px + var(--st));right:calc(14px + var(--sr));width:46px;height:46px;border-radius:12px;pointer-events:auto;border:2px solid rgba(255,255,255,.3);
  background:rgba(0,0,0,.45);color:#fff;font:700 16px var(--rxp-font);letter-spacing:-2px;z-index:6}
body.rxp-hastouch.rxp-playing #rxp-pausebtn{display:block}
.rxp-tb,.rxp-stick{display:none;position:absolute;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;z-index:5}
.rxp-tb{border-radius:50%;color:#fff;padding:0}
.rxp-b0{right:calc(24px + var(--sr));bottom:calc(24px + var(--sb));width:92px;height:92px;border:4px solid #fff;font:700 18px var(--rxp-font);box-shadow:0 6px 14px rgba(0,0,0,.4);background:var(--rxp-btn1)}
.rxp-b1,.rxp-b2{width:64px;height:64px;border:3px solid #fff;background:rgba(0,0,0,.55);font:700 14px var(--rxp-font)}
.rxp-b1{right:calc(126px + var(--sr));bottom:calc(84px + var(--sb))}
.rxp-b2{right:calc(40px + var(--sr));bottom:calc(132px + var(--sb))}
.rxp-tb.on{background:#e8a33a;box-shadow:0 0 0 4px rgba(232,163,58,.45)}
.rxp-stick{left:calc(22px + var(--sl));bottom:calc(22px + var(--sb));width:132px;height:132px;border-radius:50%;
  background:radial-gradient(circle,rgba(255,255,255,.06) 0 38%,rgba(0,0,0,.3) 39%);border:3px solid rgba(255,255,255,.55);box-shadow:0 4px 12px rgba(0,0,0,.3)}
.rxp-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;pointer-events:none;background:var(--rxp-knob1);border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.4)}
.rxp-pane[data-i="1"] .rxp-b0{background:var(--rxp-btn2)}
.rxp-pane[data-i="1"] .rxp-knob{background:var(--rxp-knob2)}
body.rxp-playing .rxp-pane.touchctl .rxp-tb,body.rxp-playing .rxp-pane.touchctl .rxp-stick{display:block}
.rxp-pane.touchctl.dragmode .rxp-stick{display:none!important}
/* 2 players: each pair of thumbs on its own end — P1 stick far left / buttons by the divider, P2 mirrored */
body.rxp-two .rxp-pane[data-i="0"] .rxp-b0{right:22px}
body.rxp-two .rxp-pane[data-i="0"] .rxp-b1{right:124px}
body.rxp-two .rxp-pane[data-i="0"] .rxp-b2{right:38px}
body.rxp-two .rxp-pane[data-i="1"] .rxp-stick{left:auto;right:calc(22px + var(--sr))}
body.rxp-two .rxp-pane[data-i="1"] .rxp-b0{right:auto;left:22px}
body.rxp-two .rxp-pane[data-i="1"] .rxp-b1{right:auto;left:124px}
body.rxp-two .rxp-pane[data-i="1"] .rxp-b2{right:auto;left:38px}
@media (max-height:450px){.rxp-b0{width:76px;height:76px}.rxp-b1,.rxp-b2{width:56px;height:56px}.rxp-b1{right:calc(108px + var(--sr));bottom:calc(70px + var(--sb))}.rxp-b2{bottom:calc(110px + var(--sb))}
  .rxp-stick{width:112px;height:112px}.rxp-knob{width:50px;height:50px;margin:-25px 0 0 -25px}
  body.rxp-two .rxp-pane[data-i="0"] .rxp-b1{right:106px}body.rxp-two .rxp-pane[data-i="1"] .rxp-b1{left:106px}}
#overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:var(--rxp-scrim);padding:16px;z-index:20;font-family:var(--rxp-font)}
#overlay.hide{display:none}
#overlay.docked{background:transparent;align-items:flex-end;justify-content:flex-end;pointer-events:none}
#overlay.docked .rxp-card{pointer-events:auto;max-width:380px;padding:18px 22px}
.rxp-card{background:var(--rxp-card);color:var(--rxp-ink);border-radius:24px;padding:26px 30px;max-width:480px;width:100%;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.45);border:4px solid var(--rxp-accent);max-height:calc(100vh - 32px);overflow:auto;user-select:none;-webkit-user-select:none}
.rxp-card.menu{background:var(--rxp-card-menu);overflow-x:hidden}
.rxp-card h2{margin:0 0 6px;font-size:34px;color:var(--rxp-title)}
.rxp-card .sub{margin:8px 0 14px;font-size:15px;opacity:.75;text-transform:uppercase;letter-spacing:.08em}
.rxp-card ul{list-style:none;padding:0;margin:0 0 18px;text-align:left;font-size:16px;line-height:1.45}
.rxp-card li{padding-left:30px;position:relative;margin:4px 0}
.rxp-card li b{color:var(--rxp-accent-dark)}
.rxp-card li::before{content:attr(data-i);position:absolute;left:0;top:0}
.rxp-card button{font:700 22px var(--rxp-font);color:#fff;background:var(--rxp-accent);border:0;border-bottom:5px solid var(--rxp-accent-dark);border-radius:16px;padding:12px 34px;cursor:pointer}
.rxp-card button:hover{background:var(--rxp-accent-hi)}
.rxp-card .ghost{background:var(--rxp-soft)!important;color:var(--rxp-accent-dark)!important;border-bottom-color:var(--rxp-soft-edge)!important}
.rxp-menuhead{background:radial-gradient(ellipse at 50% 20%,var(--rxp-head-hi),var(--rxp-head) 70%);border-radius:18px;margin:-8px -10px 12px;padding:16px 18px 10px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}
.rxp-menuhead .rxp-rexy{display:block;width:250px;max-width:72%;margin:0 auto}
.rxp-menuhead .rxp-presents{font:600 15px var(--rxp-font);color:#f4eccc;letter-spacing:.32em;margin:2px 0 6px;padding-left:.32em}
.rxp-menuhead .rxp-gamelogo{display:block;width:100%;margin:0 auto;filter:drop-shadow(0 4px 3px rgba(0,0,0,.4))}
.rxp-menuhead .rxp-title{font:700 52px/1.05 var(--rxp-font);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.3);margin:4px 0 6px}
@media (max-height:520px){.rxp-menuhead{padding:8px 12px 4px;margin-top:-14px}.rxp-menuhead .rxp-rexy{width:130px}.rxp-menuhead .rxp-presents{font-size:12px;margin:0 0 3px}.rxp-menuhead .rxp-gamelogo{width:auto;max-width:100%;height:52px}.rxp-menuhead .rxp-title{font-size:34px}}
@media (max-width:640px){.rxp-menuhead .rxp-title{font-size:40px}}
.rxp-modes{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-bottom:12px}
.rxp-modes .rxp-break{flex-basis:100%;height:0}
@media (max-width:480px){.rxp-card .rxp-modes button{padding:12px 20px;font-size:20px}}
.rxp-card .keys{font-size:13px;line-height:1.7;opacity:.85}
.rxp-card .keys.tip{margin-top:8px;background:rgba(255,255,255,.5);border-radius:10px;padding:6px 10px}
.rxp-card .keys.rexy{margin-top:8px;color:#cc3366}
.rxp-card .keys.padsSeen{text-align:left;margin:4px 0 6px}
.rxp-card kbd{display:inline-block;min-width:20px;padding:0 5px;border-radius:5px;background:var(--rxp-soft);border-bottom:2px solid var(--rxp-soft-edge);font:600 12px var(--rxp-font);margin:0 1px}
.rxp-card .p1,.rxp-card .p2{font-weight:700;padding:1px 7px;border-radius:7px;color:#fff}
.rxp-card .p1{background:var(--rxp-p1)}.rxp-card .p2{background:var(--rxp-p2)}
.rxp-card .ctl{display:flex;gap:18px;text-align:left;margin:8px 0 14px;flex-wrap:wrap}
.rxp-card .ctlcol{flex:1;min-width:200px}
.rxp-card .ctlhead{font-weight:700;margin-bottom:6px}
.rxp-card .ctlhead small{font-weight:500;opacity:.6}
.rxp-card .segs{display:flex;gap:4px;margin-bottom:8px;flex-wrap:wrap}
.rxp-card .seg{font:600 13px var(--rxp-font);padding:6px 9px;border-radius:10px;border:0;border-bottom:3px solid var(--rxp-soft-edge);background:var(--rxp-soft);color:var(--rxp-accent-dark)}
.rxp-card .seg.on{background:var(--rxp-accent);color:#fff;border-bottom-color:var(--rxp-accent-dark)}
.rxp-card .seg.sm{padding:4px 7px;font-size:12px}
.rxp-card .ctl table{width:100%;border-collapse:collapse;font-size:14px}
.rxp-card .ctl td{padding:3px 0}
.rxp-card .ctl td:last-child{text-align:right}
.rxp-card .bind{font:600 13px var(--rxp-font);min-width:92px;padding:5px 10px;border-radius:9px;border:0;border-bottom:3px solid var(--rxp-soft-edge);background:#fff;color:var(--rxp-ink);cursor:pointer}
.rxp-card .bind:hover{background:#fff8dc}
.rxp-card .bind.listen{background:#ffe27a;animation:rxp-pulse .6s infinite alternate}
@keyframes rxp-pulse{to{background:#fff3c4}}
.rxp-card .ctl select{font:500 12px var(--rxp-font);max-width:180px}
.rxp-card .warn{font-size:12px;color:#b5651d}
.rxp-card .ctlnote{background:var(--rxp-accent);color:#fff;border-radius:10px;padding:8px 12px;font-weight:600;margin:6px 0}
.rxp-credits{margin-top:14px;padding-top:10px;border-top:2px solid rgba(0,0,0,.08);font-size:13px;opacity:.85;line-height:1.6}
.rxp-credits a{color:#cc3366;font-weight:600;text-decoration:none}
.rxp-credits a:hover{text-decoration:underline}
.padfocus{outline:4px solid #ffcc00!important;outline-offset:3px;box-shadow:0 0 0 8px rgba(255,204,0,.35)!important;position:relative;z-index:1}
`;
  // first in <head>, so the game's own stylesheet (its colours) always wins
  const el = document.createElement('style'); el.id = 'rxp-style'; el.textContent = css; document.head.prepend(el);
}
