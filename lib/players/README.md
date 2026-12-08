# Rexy Players: the Rexy Arcade menu and controls template

**Every Rexy Arcade game uses this template.** It is the one menu and controls system for the whole arcade. When it
gets better (more devices, more platforms), every game gets the improvement.

The goal: **any controller, against any controller, on as many devices as possible.**
- Someone on Rexy Wheels can play someone on a gamepad, a keyboard, a phone screen or a mouse, on the same machine.
- They play simple, fun, split-screen games.
- Every movement and every action can be remapped to whatever the player has.

## What every game gets
- **Title card:** Rexy Arcade logo, "presents", the game's logo (or its name), a how-to list, then
  **1 Player / 2 Players / 🎮 Controls** (or just **Play** for 1-player games), a summary of each player's controls,
  and the Rexy Gaming credits.
- **Each player picks their own device:** 👆 touch, 🖱️ mouse (this includes Rexy Wheels in mouse mode), ⌨️ keys, or
  🎮 pad (this includes Rexy devices in joystick mode, Xbox / PlayStation / Switch pads, and the Steam Deck).
- **Everything can be remapped, and is saved in the browser:**
  - **Movement:**
    - keys: any 4 keys;
    - pad: left stick, right stick, **Buttons** (any 4 pad buttons, D-pad by default), **Bound axes**, or **Any**;
    - **Bound axes** (1.6): click **↔ axis**, then move the wheel or stick, and the kit listens for whichever axis
      moves; the same for **↕ axis**. Bound axes are read straight, with no deadband and no curve: how far is how fast;
    - **🎡 Rexy Wheels (joystick)** (1.6.2): one click sets up Rexy Wheels in joystick mode: axis 3 pans, axis 4 tilts,
      3× a thumb stick's speed (`rexyAxes`, `rexySpeed`), joystick button 0 does the first action and button 2 the
      second (`rexyButtons`). It has its own Sensitivity: ×1 there means 3× the joystick input;
    - **⊘ Null drift** (1.6.3): some controllers (Rexy Wheels) read a hair off zero when still. With bound axes, click it
      and keep the controls still for a second: the kit takes the biggest reading it saw and ignores exactly that much either side
      (0.12 at rest → ±0.12), with no jump past it;
    - mouse: movement, with click to grab the cursor;
    - touch: thumb stick, or drag the screen.
  - **Movement options for every device:**
    - **↔ Flip** and **↕ Flip** reverse a direction;
    - **⤡ Swap** swaps across and up/down (handy for a Rexy Wheel fitted the other way round);
    - **Sensitivity** (− / +, 0.1 to 5) for every device, in every game. Each device keeps its own, so a player's mouse,
      pad and keys can each be set differently. Everything starts at ×1 (1.6.5 reset any saved values to ×1 once).
  - **Actions** (fire, zoom, jump…): any key, any mouse button, any pad button or trigger, plus on-screen buttons
    for touch.
- **🎮 One pad, two players** (game decks only: the button shows on a Steam Deck, ROG Ally or Legion Go, or when the game sets `sharedPad: true`; `sharedPad: false` hides it everywhere): P1 has the left stick, D-pad and left shoulder buttons; P2 has the right
  stick and right shoulder buttons.
- **Gamepads** work the same in every browser, including the raw Linux / Steam Deck layout. The first pad that
  connects goes to P1 automatically, unless the player has already saved their own controls.
- **Touch:** in 2 players, each player's thumbs sit on their own end of the screen.
- **Split screen** for 2 players: left half and right half, with a divider.
- **Pausing:** Esc, Start, alt-tab, the Steam overlay, losing the mouse lock, or the touch ❚❚ button. The pause card
  has Resume, Controls and Quit.
- **Gamepad menu navigation:** the D-pad or left stick moves, A presses, B goes back, LB/RB scroll. Steam Deck
  Verified needs this.
- **Full screen** on Android and iPad when play starts, plus an "Add to Home Screen" tip on iPhone.

## Two kinds of game
- **Racing games** like Rexy Racer (`mode: 'move'`):
  - **Direct control.** Every input moves the target straight up, down, left and right, relative to the screen.
    There's no throttle and no steering. The skill is navigating the course.
  - **Mouse and Rexy Wheels** move it one screen pixel per count, read raw, so the wheels feel exactly like the
    desktop pointer.
  - **Sticks, D-pad, keys and the touch stick** move it at a steady speed.
  - **A dragged finger** moves it 1:1 with the finger.
- **Aiming games** like Pea Shooter (`mode: 'aim'`, the default): the same inputs turn a view instead.

Try them:
- `lib/players/demo-racer.html`: "Kit Racer", a racing game with 1 or 2 players. Add `?one` to the address for the
  1-player version.
- `lib/players/demo.html`: "Block Knocker", a tiny three.js aiming game.

## Files

| File | What it is |
|---|---|
| `rexy-players.js` | The template itself: one ES module, with its own CSS built in. It has no dependencies and nothing 3D. `KIT_VERSION` says which version it is. |
| `rexy-arcade-logo.webp` | The logo at the top of the title card. |
| `demo-racer.html` | A working racing game (2D, move mode, no buttons). Copy its shape for a racing game. |
| `demo.html` | A working aiming game (3D). Copy its shape for an aiming game. |
| `NEW-GAME-PROMPT.md` | Rob's paste-in prompt for starting a new game. |
| `kit-users.txt` | Game folders outside `games/` that use the template (one path per line). |

## Keeping every game up to date
Each game keeps a copy of `rexy-players.js` and `rexy-arcade-logo.webp` next to its `index.html`. That way it works
on its own, in the arcade, and in the offline desktop and mobile builds.

The copies are never edited by hand. To change the template:
1. Change `lib/players/rexy-players.js`, and bump `KIT_VERSION`.
2. Test it with both demos.
3. Run `node tools/update-players-kit.mjs`. It copies the new version into every game under `games/` that uses it,
   plus every folder in `kit-users.txt`.
4. Rebuild any platform builds (desktop / mobile) of those games.

`node tools/update-players-kit.mjs --check` just lists which games are out of date.

**New games:** copy the two files in, and add the game's work folder to `kit-users.txt`.

## Using it

```js
import { createPlayers } from './rexy-players.js';

// a racing game (direct control, like Rexy Racer)
const rp = createPlayers({
  id: 'myracer',                        // controls are saved under 'myracer.controls'
  canvas,                               // mouse lock + drag happen on this
  mode: 'move',
  players: 2,                           // or 1: one Play button and no P2 settings
  title: 'My Racer',                    // or logo: 'my-racer-logo.webp'
  mouseWord: 'Mouse or Rexy Wheels',
  actions: [],                          // Rexy Racer has no buttons. Add some if the game needs them (see Actions).
  howTo: () => [['🏁', 'Steer round the track: <b>2 laps</b>.']],   // the 🎮 line is added for you
  onStart: n => { /* 1 or 2 players: reset the round */ },
});
rp.menu();

function frame(t) {
  requestAnimationFrame(frame);
  for (const p of rp.poll(dt)) {        // call EVERY frame, menus included (remapping and Start-to-resume need it)
    marker[p.i].x += p.move.x / worldScale;   // screen pixels this frame (flip / swap / sensitivity already applied)
    marker[p.i].y += p.move.y / worldScale;
    if (p.pressed.boost) boost(p.i);     // pressed = went down this frame, held = down now
  }
  for (let i = 0; i < rp.count; i++) {  // 1 view, or 2 side by side
    const v = rp.viewport(i);           // {x, y, w, h} in CSS px from the top-left
    drawView(i, v);                     // 2D: scale the course into v; 3D: setViewport + setScissor (y from the bottom)
  }
}
```

An aiming game is the same, but with `mode: 'aim'` (or left out), and it turns by `p.aim` (radians) instead:

```js
for (const p of rp.poll(dt)) {
  const me = players[p.i], zk = me.cam.fov / 70;
  me.yaw -= p.aim.x * zk;  me.pitch -= p.aim.y * zk;   // clamp pitch yourself
  if (p.pressed.fire) shoot(me);
  me.zoomed = !!p.held.zoom;                            // held, or latched on for touch AIM
}
```

When a round ends, call `rp.end()`, then show results with `rp.showCard(html, onButton)`. Any
`<button data-m="…">` in the HTML calls `onButton(m)`.

Each player's entry from `rp.poll(dt)` has:

| Field | What it is |
|---|---|
| `i` | Which player (0 or 1). |
| `device` | `'touch'`, `'mouse'`, `'keyboard'` or `'gamepad'`. |
| `move` / `aim` | How far to move this frame: pixels in move mode, radians in aim mode. |
| `stick` | Where the stick, keys or buttons are pushed right now, from −1 to 1 (rarely needed). |
| `pressed` | `{actionId: true}` for actions that went down this frame. |
| `held` | `{actionId: true}` for actions that are down now. |
| `value` | Each action from 0 to 1. Pad triggers give how far they're pulled. |

### Options

| Option | Default | What it does |
|---|---|---|
| `id` | required | Save key prefix (`<id>.controls`). |
| `canvas` | required | The game's canvas. |
| `mode` | `'aim'` | `'move'` (racing: direct screen-relative movement, in pixels) or `'aim'` (turn a view, in radians). |
| `players` | `2` | `1` for single-player games. |
| `actions` | `[]` | 0 to 3 buttons (see below). |
| `title` / `logo` | — | The game's name, or a logo image to show instead of the name. |
| `mouseWord` | `'Mouse'` | How the title card names the mouse ("Mouse or Rexy Wheels"). |
| `sensitivity` | on | A Sensitivity row (− / +, 0.1 to 5) for each player in Controls, kept per device. `false` hides it. |
| `rawMouse` | on in move mode | Raw, un-accelerated mouse counts (`unadjustedMovement`), with a fallback. |
| `moveFilter(dx, dy, i)` | — | Move mode only. Vets each raw mouse event before the kit adds it to the frame. Return `[dx, dy]` to use it (changed or not), or nothing to drop it. A single impossible delta is usually a pointer warp - the cursor hitting a screen edge, or the lock re-engaging - and only the game knows what counts as impossible in its own world. Rexy Racer uses it to throw away jumps bigger than a hand could make. Without it, nothing changes. |
| `arcadeLogo` | `'rexy-arcade-logo.webp'` | Set to `null` to hide it. |
| `headArt` | — | Extra HTML under the logo (Pea Shooter puts its turret drawing here). |
| `howTo()` | — | `[emoji, html]` lines for the title card. The kit adds the 🎮 controls line itself, in the right wording for P1's device. |
| `controlsLineAt` | `1` | Where in the list the 🎮 line goes. |
| `menuExtra()` / `onMenu(m)` | — | Extra HTML under the header (e.g. a level picker of `<button data-m="L:kitchen">`), and what its buttons do. |
| `onStart(n)`, `onPause()`, `onResume()`, `onQuit()` | — | Hooks. Without `onQuit`, Quit goes back to the title card. |
| `pauseInfo()` | — | A line of HTML under "Paused" (e.g. the score). |
| `quit` | `true` | Set to `false` to hide Quit on the pause card. |
| `controlsExtra()` / `onControls(a, btn)` | — | Extra rows in the Controls card (e.g. a Graphics row using `<button class="seg sm" data-a="gfx" data-v="2">`). |
| `stickLabel` | `'Move'` / `'Aim'` | What movement is called in the menus. |
| `designer` | `'Rob Portazier'` | The "Game design by" credit. |
| `lookSpeed`, `touchSpeed`, `keySpeed`, `mouseSens`, `dragSens`, `dragMouseGain` | pixel values (move), or Pea Shooter's values (aim) | How fast movement feels. |
| `rexyAxes`, `rexySpeed`, `rexyButtons` | `[3, 4]`, `3`, `[0, 2]` | The 🎡 Rexy Wheels (joystick) preset: pan and tilt axes, speed against a thumb stick, and the joystick buttons for the 1st and 2nd actions. |
| `sharedPad` | `'auto'` | The 🎮 One pad, two players button: `'auto'` shows it only on a game deck (Steam Deck, ROG Ally, Legion Go), `true` always, `false` never. |

### Actions

| Field | Meaning |
|---|---|
| `id` | Name used in `pressed` / `held` / `value`. |
| `label` | Shown in the menus ("Boost"). |
| `verb` | Shown in the how-to line ("boost"). |
| `keys` | `[P1 key, P2 key]` as `KeyboardEvent.code`. Space also triggers P1's first action. |
| `pad` | Pad button: `'RT' 'LT' 'RB' 'LB' 'A' 'B' 'X' 'Y'`, a button number, or an axis like `'a5+'`. Give `[P1, P2]` to differ per player. |
| `shared` | `[P1, P2]` buttons for the One pad, two players preset (left side, right side). |
| `mouse` | Mouse button for the mouse player (0 left, 2 right). Leave it out for none. |
| `touch` | Label of its on-screen button. Leave it out for no touch button. |
| `latch` | The touch button toggles on/off (like Pea Shooter's AIM) instead of being held. |

### Limits of browsers (and what we do about them)
- **Only one mouse.** A browser sees every mouse as one pointer, so only one player can be on 🖱️ mouse. The menu
  stops a second player choosing it. For two Rexy Wheels sets on one machine, put them in joystick mode: each one
  then shows up as its own gamepad, and each player picks their pad in Controls.
- **Mouse lock:** where a browser won't lock the cursor (iPhone, iPad, some embeds), the mouse drags to move / aim,
  and a click without dragging fires.

### Hooks for platform shells (desktop, Android, iOS…)
A platform wrapper adds its own bits to the menus from outside (a Quit button, a Display row, the version number,
the Android back button) without touching the game. These hooks stay the same in every game and every version, so
one shell works for every Rexy Arcade game:

| Hook | What it is |
|---|---|
| `#overlay` | The menu layer. It has the class `hide` when no menu is showing, and `docked` for a results card in the corner. |
| `#card` | The menu card. It is redrawn often, so watch it with a `MutationObserver`. |
| `#card .menuhead` | Present on the title card. |
| `#card h2` | It says `Paused` on the pause card. |
| `#card .modes` | The row of big buttons (add a Quit here). |
| `#card .credits` | The credits line (add a version here). |
| `#card .gfxrow` | The game's own settings row in Controls, if it has one (Pea Shooter's Graphics row). |
| `#card [data-a="done"]` | Controls' Done button (what "back" should press). |
| `#card .bind.listen` | Present while Controls is waiting for a key (back should cancel with Escape). |
| Classes `ghost`, `seg sm`, `keys` | Style a shell's own buttons and rows to match. |

Give a shell's buttons a `data-a` that starts with `pc`, `app` or another prefix of its own, and handle the clicks in
the capture phase. That way the game never sees them. Pea Shooter's `desktop/shell/desktop-shell.js` and
`mobile/shell/app-shell.js` work this way.

### What the kit owns on the page
`#rxp-hud` holds two panes, `rp.pane(0)` and `rp.pane(1)`. Put each player's HUD (score, lap, crosshair) inside their
pane, so it splits with the screen. Pea Shooter adds its own class `pane` to them and puts its scope and pea pod
inside.

The kit also owns the touch stick and buttons, the pause button (`#rxp-pausebtn`), and `#overlay` / `#card` (the
menu). A game must not have its own `#overlay` or `#card`; the kit removes them if it finds them.

`onState(state)` tells the game whenever the kit's state changes (`menu`, `play`, `paused`, `controls`, `over`).
Pea Shooter uses it to keep its own `state` in step.

The kit sets these body classes:
- `rxp-two` while 2 players are playing;
- `rxp-playing` during play;
- `rxp-hastouch` when any player is on touch.

### Theme
Every colour is a CSS variable. Override them in the game's own `<style>`; the kit's styles load first, so the
game's always win. `demo-racer.html` shows a Rexy pink / gold / blue look:

```css
:root{--rxp-accent:#336699;--rxp-accent-hi:#4f8fcb;--rxp-accent-dark:#1f4266;--rxp-title:#1f4266;--rxp-ink:#142235;
  --rxp-card:#f2f6fb;--rxp-card-menu:#e3ecf7;--rxp-head:#142235;--rxp-head-hi:#28406a;--rxp-p1:#ce2a7c;--rxp-p2:#f6be1a;
  --rxp-knob1:radial-gradient(circle at 35% 30%,#ffd0e6,#ce2a7c);--rxp-knob2:radial-gradient(circle at 35% 30%,#fff1c0,#f6be1a);--rxp-divider:#0a0d12}
```

The default look is Pea Shooter green. It uses the Fredoka font, so load it (Google Fonts, or the local copy in an
offline build).
