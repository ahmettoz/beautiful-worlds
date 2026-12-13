# Damla / beautiful-worlds

This repo is a starter template for code-made world videos. Before building or changing a world, read `skills/beautiful-worlds/SKILL.md` and follow it.

- Engine: `src/world.js` + `src/ch0_common.js`. Worlds: one `src/ch*_*.js` file per chapter.
- Build: `node tools/build.mjs` (writes index.html + render.html). Preview: `npm run stills`, `npm run preview`. Final: `npm run render`.
- Every frame must be a pure function of time t.
