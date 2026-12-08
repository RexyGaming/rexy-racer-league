# Prompt: start a new Rexy Arcade game

Copy everything below the line into a new Claude chat. Fill in the **MY GAME** section first.

---

I want to make a new browser game for **Rexy Arcade**, my arcade site.

Every Rexy Arcade game uses one shared **menu and controls template** ("Rexy Players"), so that anyone can play on
whatever controller they have, against anyone on any other controller, on as many devices and platforms as possible.
- That includes Rexy Wheels, gamepads, the Steam Deck, keyboard, mouse and touch screens.
- It's simple, fun split-screen play on one device.
- Every movement and action can be remapped.

**Use the template. Don't write your own menus or controls.**

The template does two kinds of game:
- **Racing games**, like Rexy Racer. Direct control: every input moves the target straight up, down, left and right
  on the screen. There's no throttle and no steering. The skill is navigating round a course. Mouse and Rexy Wheels
  move it pixel for pixel.
- **Aiming games**, like Pea Shooter: the same inputs turn a view.

## MY GAME
- **Name:**
- **Folder name / id** (lowercase, dashes, no leading `_`):
- **Kind of game:** racing (direct control, like Rexy Racer) or aiming (like Pea Shooter)?
- **2D or 3D:**
- **What you do** (the idea in a few lines; for racing, what the course is like and what happens if you touch the
  edge):
- **Buttons** (none, like Rexy Racer, or up to 3, e.g. "Fire", "Zoom", "Boost"; which one is the main button):
- **How a round ends, and what scores:**
- **Players:** 1 player only, or 1 / 2 players? For 2 players (split-screen, at the same time): do they race each
  other, or work together?
- **Look / colours:**
- **Logo image** (if I have one):

## Where everything is
- **The template:** `C:\Dev\Sandbox\Rexy Arcade\lib\players\`.
  - **Read its `README.md` first.**
  - `demo-racer.html` ("Kit Racer") is a small working racing game built on it.
  - `demo.html` ("Block Knocker") is a small working three.js aiming game.
  - Start from whichever matches my game.
- **Rexy Racer, the reference racing game:** `C:\Dev\Sandbox\Rexy Arcade\games\racer\`. It's the original Rexy Wheels
  game: one mouse count moves the marker one pixel. Look at how it feels and plays. **Do not edit it.**
- **The arcade rules:** `C:\Dev\Sandbox\Rexy Arcade\GAME-CONTRACT.md`. This covers the `games.json` entry, the score
  SDK `lib/rexy-leaderboard.js`, the `IN_ARCADE` pattern, and section 4 (the template).
- **Pea Shooter, the reference finished game:** `C:\Dev\Sandbox\Pea Shooter\`. It's a single-file `index.html` using
  three.js 0.160 + cannon-es 0.20 through an import map.
  - Look at it for how a finished game hangs together: HUD, sounds, results card.
  - `bundle/build-web.js` is how a game becomes an offline copy for the desktop and mobile builds.
  - `PLATFORMS.md` explains the one-game-many-platforms setup.
  - **Do not edit any Pea Shooter files.** Another chat owns them.

## How to build it
1. **Make the game in its own folder:** `C:\Dev\Sandbox\<Game Name>\`, with `index.html` as an ES module.
   - Load the Fredoka font.
   - For 3D, load three.js (and cannon-es if it needs physics) through an import map, like Pea Shooter.
2. **Copy `rexy-players.js` and `rexy-arcade-logo.webp`** from `Rexy Arcade/lib/players/` into the game folder.
   - Add the game folder's path to `lib/players/kit-users.txt`, so `node tools/update-players-kit.mjs` keeps it on
     the latest template.
   - Never edit the copy. If the template needs a change (a new device, a fix), change it in `lib/players/`, bump
     `KIT_VERSION`, test both demos, run the update script, and tell me, because every game shares it.
3. **Set up the players with the template:**
   - **Racing games:**
     - use `mode: 'move'`, with `players: 1` if it's 1-player only, and `mouseWord: 'Mouse or Rexy Wheels'`;
     - each frame, move each player's target by `p.move.x` / `p.move.y` (screen pixels; flip, swap and sensitivity
       are already applied);
     - scale the course so the same mouse movement covers the same screen distance on any screen.
   - **Aiming games:** turn by `p.aim × zoom factor`.
   - **Buttons go in `actions`.** Follow Pea Shooter's pattern for defaults:
     - P1 keys X / Z, P2 keys , / M;
     - pad RT main, LT second;
     - One pad, two players: LT/LB for P1, RT/RB for P2;
     - mouse left click main, right click second;
     - touch: a big on-screen button for the main action.
   - Call `rp.poll(dt)` every frame, menus included.
   - Draw one view, or two side by side with `rp.viewport(i)`.
   - Put each player's HUD in `rp.pane(i)`.
   - Retheme the template with its CSS variables to suit the game.
4. **Arcade hookup**, per `GAME-CONTRACT.md`:
   - an `IN_ARCADE` check with a dynamic import of `../../lib/rexy-leaderboard.js`;
   - `Rexy.submitScore` and the `rexy:gameover` message at the end of a round;
   - a `games.json` entry with `controls` listing `rexy_wheels`, `mouse`, `gamepad` and `touchscreen` (plus
     `hammerhead_wheels` / `touchpad` if they suit).
   - The game must also run standalone, with no `../../lib/` requests.
5. **Ready for every platform from day one:**
   - everything the game loads must be a local file or one of the CDN libraries `build-web.js` already knows how
     to vendor;
   - no other internet calls;
   - no file names starting with `_` (GitHub Pages hides them);
   - it must work in landscape on a phone.
6. **Test in the browser preview before showing me:**
   - no console errors;
   - 1P (and 2P if it has it);
   - keys, mouse, a pad (stick and D-pad), and the One pad, two players preset;
   - mouse against pad in 2P;
   - Flip, Swap and Sensitivity;
   - racing games: that the mouse moves the target pixel for pixel;
   - touch at phone size (landscape);
   - pause / resume (Esc and Start);
   - the Controls menu, including remapping.
   - Then send me screenshots.

## Working rules
- **I design, you build.** Follow what I've written above. Where I haven't said, make a sensible choice and list it
  for me. Ask before changing anything I specified.
- **Never push** to the Rexy Arcade GitHub repo (it's public) without my OK each time. Deploying means copying the
  game into `Rexy Arcade/games/<id>/`, adding it to `games.json`, then committing and pushing.
- **No store uploads or purchases** without my OK.
- **Plain English please.** I'm not a programmer. Keep explanations short and tell me what to click or test.
- **Desktop / mobile builds:** when the game is ready, we'll give it a `bundle/` + `desktop/` + `mobile/` setup like
  Pea Shooter's. Ask me before starting that.
