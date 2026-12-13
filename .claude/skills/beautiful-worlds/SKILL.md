---
name: beautiful-worlds
description: Make a breathtaking world video 100% with code (three.js): one continuous camera flight through original worlds, rendered frame-exact to MP4 with motion blur and music. Use when asked for a coded world, flythrough, ambience or "world video".
---

# Beautiful Worlds

Breathtaking worlds made 100% with code: no assets, no credits, no AI video. three.js draws the world, a headless browser renders every frame exactly, ffmpeg makes the MP4. This repo's `Damla` film (a dive into a water drop) is the working example: start from its code.

## Signature (overrides everything)
High quality, pleasing to the eye, VERY sharp. Check the final at 100% zoom. Original worlds, models, look and music; never rebuild someone else's world.

## Start from the template
- `src/world.js` = renderer, compositor, post, motion blur. `src/ch0_common.js` = shared GLSL noise and builders (`softPoints`, `billboards`, `instMesh`). `src/chA..chE_*.js` = one chapter each.
- A chapter is `{t0, t1, scene, cam(t), update(t, camera), look(t), style}`. Two chapters overlap in time and the compositor blends them (`style 0` lens-dive, `1` bright dissolve). To make a new world: replace the chapter files, keep the engine.
- `node tools/build.mjs` concatenates the chapters into `index.html` (opens in any browser, CDN three.js) and `render.html` (local three.js for rendering).
- The page is a pure function time -> picture (`renderAt(t)`, `renderBlur(t, n, shutter)`). Never use real time, `Math.random()` at draw time or frame-dependent state: every frame must be reproducible from `t`.

## Story
- One take, zero cuts, a hook in the first 2 s, and scale that escalates to a final reveal (here: leaf -> microscopic ocean -> crystal tunnel -> glowing abyss -> galaxy -> white-out that loops back to frame 0).
- A new world every 6-10 s. The next destination should be visible or hinted before you reach it.
- Loop the end into the first frame so the video replays seamlessly.

## Look
- Constant foreground parallax: things whip past close to the lens. Camera low and fast, banking into turns.
- One particle type per world (dust, spores, bubbles, snow, embers), drawn additive and soft, faded by distance.
- Warm key light or strong emissive accents; dark flat lighting looks cheap.
- Post: bloom (per-chapter strength), ACES tonemap, saturation and colour grade per chapter, vignette, light film grain, tiny chromatic aberration.
- Motion blur from accumulated sub-frames (`BLUR=6`, shutter 0.5 frame). This alone makes it feel filmed.
- Instanced geometry and custom shaders for density: thousands of objects, never a few big plastic blobs.

## Pipeline
1. Write or change chapters, `node tools/build.mjs`, open `index.html` to scrub with the time bar.
2. Contact sheet first: `npm run stills` (6 moments at full quality, then `tools/grid.sh sheet.jpg 3 stills/*.png`). Fix the look before any long render.
3. Quick preview: `npm run preview` (960x540 30 fps, no blur).
4. Final: `npm run render` -> `damla.mp4`, 1920x1080 60 fps, BLUR=6. Raw RGBA leaves the page via `gl.readPixels` + POST straight into ffmpeg (no PNG encode), in 2 s chunks that resume if stopped.
5. Run the final on a real GPU: macOS uses Metal (`--use-angle=metal`), Windows d3d11; Linux defaults to SwiftShader (CPU, slow; set `ANGLE=gl` or `vulkan` if you have a GPU). Measure s/frame on the first chunk before promising a time. Rough guide: Apple M-series Pro at BLUR=6 is about 0.45 s/frame (about 22 min for 48 s).
6. Music: `python3 synth.py raw.wav` (numpy only), then master to about -14 LUFS: `ffmpeg -i raw.wav -af loudnorm=I=-14:TP=-1 music.wav`. Every reveal gets a sound.
7. Flash safety: check no frame swings most of the picture between dark and bright within 3 frames (white-outs must ramp over at least 0.5 s).

## Gotchas (learned the hard way)
- `ShaderPass` clones its uniforms: set render-target textures on the pass after creating it.
- `normalize(cross(dFdx(p), dFdy(p)))` can be NaN on flat pixels; NaN through bloom turns into giant white glows. Guard it.
- Additive points converging at a tunnel's vanishing point make a white blob; fade them with fog.
- Keep the camera's near plane small (0.05) for macro shots, and never fly through geometry.
- Headless Chrome with `toDataURL` per frame is several times slower than `readPixels` to a pipe.

## Level up (bigger worlds)
For large terrain worlds, split BAKE from DRAW (technique from github.com/crossps/world-turtle-3js, MIT): Python (numpy, numba, scipy) bakes heightfields with hydraulic erosion, sun shadow and AO, every plant position and the camera path into binary files once; three.js only draws them. That buys eroded ground, 100k+ instanced plants with LODs, ray-marched haze and clouds, and a camera solved in one timeline file (spline, smoothing, never-through-ground lift, look-ahead aim, roll from yaw rate).

## Quality bar
- Sharp at 100% zoom, no shimmer, no NaN glows, no popping.
- Smooth camera (no felt keyframes), one take, seamless loop.
- Dense detail and foreground parallax in every world.
- Motion blur on, post on, per-world grade.
- Music mastered near -14 LUFS, sound on every reveal.
- Contact sheet approved before the final render.
- Original content; credit any adapted code (keep its license notice).
