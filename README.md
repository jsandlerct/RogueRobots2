# Rogue Robots 2: Punchbot's Last Stand

A browser action game. Steer one Punchbot around a server room and punch robots into other robots.

Play it: https://jsandlerct.github.io/RogueRobots2/

    npm install
    npm run dev      # play while editing
    npm test         # core rules, no browser needed
    npm run build    # one self-contained file, dist/index.html, that opens straight from disk

The design is in `docs/SPEC.md`. Working rules are in `CLAUDE.md`. Progress is in `TODO.md`.

To release, raise `version` in `package.json` and push to `main`. GitHub Actions tests, builds and deploys it.

Game design by Jeff Sandler. Sprites and sound effects come from the first Rogue Robots.
Title and between-waves music by Sophia Sandler. The original battle track and the victory track are AI-generated. Second battle track: "i took four melatonin gummies...and im not even tired!"
by sicktomystomach, used with the band's permission, all rights reserved.
Headings use Russo One by Jovanny Lemonad (SIL Open Font License, `src/assets/russo-one-LICENSE.txt`).
`tools/build_sprites.py` makes the small sprite sheets from the originals (needs numpy, Pillow and scipy).
