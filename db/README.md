# Database

The Rexy leaderboard lives in Supabase, not in this repo — its schema and migrations
are kept alongside the arcade rather than inside it. This folder carries only the one
migration the League build needs, so it is here to run rather than to hunt for.

**`migration-per-control.sql`** — paste into the Supabase SQL editor and Run. Safe to
re-run, and it touches no existing row.

It does three things:

1. Adds `keyboard` as a control (this is `migration-keyboard.sql`'s change, folded in,
   so this file replaces it).
2. Makes the board **one row per player per control**, and teaches the control filter
   the value `wheels`, meaning either hand-wheel control. A hand-wheel time and a
   mouse time were fighting over one slot before, and since a mouse is quicker the
   wheel time simply vanished.
3. Makes the rank a posted run reports back the rank on the board the player is
   looking at. It used to count every raw run in the game, on any control, including
   the player's own earlier attempts — so somebody who had just gone top could be told
   they were ninth.

Until it is run the client degrades quietly: the Hand-wheels filter returns an empty
board instead of erroring, and posting still works, just without the new fields.
