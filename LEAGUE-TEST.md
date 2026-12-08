# Rexy Racer — League: test build

A private snapshot of the whole arcade, taken 8 December 2026, so you can drive the
League work on your Mac. **The live arcade has not been touched** — nothing here has
been pushed to `RexyGaming/rexy_arcade`.

---

## Run it

```bash
cd rexy-racer-league
python3 -m http.server 8788
```

Then open **http://localhost:8788/#game=league-one**

(It has to be served, not opened as a file — the game loads its level, art and car
data with `fetch`, and a `file://` page is not allowed to do that.)

Python 3 is already on macOS. If `python3` is missing, `npx serve -l 8788` does the
same job.

The level editor is at **http://localhost:8788/editor/** if you want to build another
League course. Generator panel, crossovers, the line-checkpoint tool and lap count
are all in there.

---

## What to try

### The menu
League no longer drops you straight into a race. **1 Player** and **2 Players** sit at
the top of the title card, and either one takes you to a setup card first.

### The car picker
On the setup card, not the title card. Only League courses have one.

- Twelve badges, four across. Tap one and the stat bars and the quip change with it.
- In **2 Players** you each pick your own. The chips at the top say who is choosing;
  tap the other chip to hand over. Selected cars carry a P1 or P2 badge, and a car one
  of you is holding is greyed out for the other — you cannot both drive the same one.
- **F1 Racer** is the only one with the new art: the 3D pixel badge in the picker and
  the animated sprite on the track. The other eleven use the flat badge for both until
  you send me their gifs.
- Your pick is remembered.
- The car always points the way you are driving. Drive a slow circle and watch the nose.

The names, quips and numbers all live in `games/racer/cars.json`, not in the code —
edit that file, reload, done. They are for show: every car has identical speed and
handling, because they are all driven by the Rexy Wheels.

### Ghosts
There is no Ghost button on a League course any more — League *is* ghost racing, so it
is always on. In a 1 Player race the setup card asks **which** ghost you are going
after, listing every one on the shelf for that course, quickest first. The old button
is still there on the six trial courses, where it means what it always did.

- Your first run has nothing to race — it just records.
- From the second run on you are racing your own best time. The ghost is translucent,
  wears the car you drove it in, and leaves a short trail.
- **Gap** appears in the HUD: `▲ 1.4` means you are a second and a half up on your
  best, `▼ 0.8` means you are behind it. It holds up through a crossover and over
  three laps.
- A run only replaces your ghost **if it is faster**. A slower run is thrown away.
- Ghosts are kept per level *and per control*, so your mouse ghost and your
  hand-wheel ghost are separate shelves. Switch control on the result card and the
  ghost follows you to the right one.
- Ghosts live in that browser's storage, so your Mac starts with an empty shelf.

### League One, rebuilt
Ten laps of a figure of eight, about twelve seconds a lap. There are **no gates and no
checkpoints**: laps are counted off the course itself, so there is nothing to aim at
and nothing to miss. Driving it backwards over the line subtracts exactly what driving
it forwards added, and cutting across the middle of the eight earns you nothing — you
have to come back to where you left the road.

Where the course crosses itself there is now a **bridge**. One side of the lap takes
you over the top; the other takes you into the tunnel underneath, where you vanish
for about four tenths of a second and come out the far side. Your ghost does the same.
You can still see yourself on the minimap while you are under there.

Worth a look: drive at the bridge from both directions, and try cutting the middle of
the eight to check it gives you nothing.

### Laying your score down before you leave
At the end of a run the card tells you whether the ghost was beaten, and holds your
time with a nudge that it is **not posted yet**. Post it, or walk away and lose it.

### Exit to arcade
On the title card, the pause menu and the result card. The first two now come from
the Rexy Players kit itself (1.6.7), so every game in the arcade gets them, and they
only appear when the game is running inside the arcade — open a level on its own and
there is nowhere to go back to, so there is no button.

### 2 Players in League
You never collide. Neither of you can shove the other off, so both times stand up on
their own, and you both get the chance to post afterwards. On the trial courses the
Ghost button still decides whether the two of you are solid.

---

## Worth knowing

- **Posting a score posts it for real.** The leaderboard talks to the live Supabase
  project, so a time you lay down from your Mac lands on the real board.
- **The leaderboard is now one row per player per control.** The League board opens
  on a new **Hand-wheels** filter, which means Rexy Wheels and Hammerhead together —
  a League time is a hand-wheel time. Every control is still in the dropdown, and
  Keyboard has been added to it.
  This half needs `db/migration-per-control.sql` run in the Supabase SQL editor
  before it does anything. Until then the Hand-wheels filter is simply empty rather
  than broken, and every other filter behaves exactly as it does today. Nothing on
  the existing board changes when you run it: every score posted so far is a Rexy
  Wheels score, so nobody yet holds a second row.
  That file also contains the keyboard migration, so it replaces
  `migration-keyboard.sql` — run this one and you are up to date either way.
- League ghosts are local-only so far. The hook for racing someone else's ghost off
  the board is in place (`CHALLENGE`) and empty.
- The rank a posted run reports back is now the rank on the board you are actually
  looking at. It used to count every raw run in the game on any control, so it could
  tell you that you were ninth on a run that had just put you top.
- `games/racer/rexy-players.js`, `games/pea-shooter/rexy-players.js` and
  `lib/players/rexy-players.js` are in here because the game will not load without
  them — but they are the Pea Shooter chat's to own and push, not mine.
- `lib/config.js` carries the Supabase **anon** key, which is public by design and
  already in the live repo; RLS is what protects the data. There is no service key
  anywhere in this tree.
