"""Put a Rexy Racer level in the arcade folder WITHOUT publishing it, so the level editor's
Open menu lists it under "Not in the arcade yet".

    python tools/stage_level.py path/to/my-level.json [more.json ...]

Writes games/racer/levels/<id>.json and lists it in games/racer/levels/unpublished.json.
The arcade grid (games.json) is untouched. Publish later with tools/add_level.py, which
takes it off the unpublished list.
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = os.path.join(ROOT, 'games', 'racer', 'levels')
UNPUBLISHED = os.path.join(LEVELS, 'unpublished.json')


def main(paths):
    with io.open(os.path.join(ROOT, 'games.json'), encoding='utf-8') as f:
        live = {g['id'] for g in json.load(f)}
    drafts = []
    if os.path.exists(UNPUBLISHED):
        with io.open(UNPUBLISHED, encoding='utf-8') as f:
            drafts = json.load(f)
    for path in paths:
        with io.open(path, encoding='utf-8') as f:
            doc = json.load(f)
        lid = doc.get('id', '')
        if doc.get('format') != 'rexy-racer-level' or not re.fullmatch(r'[a-z0-9_-]+', lid):
            sys.exit('%s: not a Rexy Racer level with a valid id' % path)
        if lid in live:
            sys.exit('%s: %s is already in the arcade - update it with tools/add_level.py' % (path, lid))
        with io.open(os.path.join(LEVELS, lid + '.json'), 'w', encoding='utf-8', newline='\n') as f:
            json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
        drafts = [d for d in drafts if d['id'] != lid] + [{'id': lid, 'title': doc.get('title', lid)}]
        print('staged %s (%s) - in the editor under "Not in the arcade yet"' % (lid, doc.get('title', lid)))
    with io.open(UNPUBLISHED, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(drafts, f, ensure_ascii=False, indent=2)
        f.write('\n')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
