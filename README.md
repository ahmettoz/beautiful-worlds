# Damla: a world made 100% with code

![Damla](docs/demo.gif)

A 48-second film with no assets, no AI video and no 3D software: just three.js, shaders and a headless browser. One continuous dive into a water drop on a leaf: a microscopic ocean, a crystal tunnel, a glowing deep-sea abyss, a galaxy, then a white-out that loops back to the leaf. The music is synthesized with numpy, also from code.

This repo is the full source **and** a starter kit: it includes a Claude Code skill, so you can ask Claude to build your own world on top of it.

![Six moments from the film](docs/stills.jpg)

## Make your own world with Claude Code

```bash
git clone https://github.com/ahmettoz/beautiful-worlds
cd beautiful-worlds
npm install
claude
```

Then just ask, for example:

> Make me a world video: a paper boat sailing down a rain gutter that turns into a river, then a canyon, then the sea at night.

The `beautiful-worlds` skill (in `.claude/skills/`) loads automatically inside this folder. It tells Claude how the engine works, the look and story rules, the render pipeline, and the quality bar. To use the skill in any folder, copy `skills/beautiful-worlds/` to `~/.claude/skills/`.

**Share what you make and tag me on X: [@YOUR_X_HANDLE](https://x.com/YOUR_X_HANDLE).** I'd love to see your worlds.

## Run it yourself

Requirements: Node 18+, Google Chrome. Python 3 + numpy only if you want to regenerate the music.

| Command | What it does |
|---|---|
| `npm run build` | Builds `index.html` (open it in a browser: play, pause, scrub, drag to look around) and `render.html` |
| `npm run stills` | Six full-quality frames into `stills/` to check the look |
| `npm run preview` | Fast 960x540 30 fps video into `out-preview/video.mp4` |
| `npm run render` | Final `damla.mp4`: 1920x1080, 60 fps, motion blur, music |

The final render uses your GPU through Chrome: Metal on macOS, Direct3D on Windows. On Linux it defaults to SwiftShader (CPU, slow); set `ANGLE=gl` or `ANGLE=vulkan` if you have a GPU. On an Apple M-series Pro it takes about 20-25 minutes. The render works in 2-second chunks, so if you stop it, run it again and it continues where it left off.

Options: `BLUR=1 npm run render` renders without motion blur (about 6x faster). `NAME=my.mp4`, `W`, `H`, `FPS` change the output.

## How it works

- **Chapters.** Each world is one file in `src/` (`chA_leaf.js` ... `chE_galaxy.js`) with its own scene, camera path and look. Neighbouring chapters overlap in time, and a compositor blends them: a lens "dive" into the drop or a bright dissolve.
- **Pure frame function.** The page draws any moment from `t` alone, so every frame is reproducible and the render is frame-exact, never real-time.
- **Motion blur.** Each output frame averages 6 sub-frames across half a frame of shutter, like a real camera.
- **Post.** Bloom, ACES tonemapping, per-chapter grade and saturation, vignette, grain, slight chromatic aberration.
- **Fast capture.** Frames leave Chrome as raw pixels (`gl.readPixels`) and stream straight into ffmpeg (x264, CRF 12), with no PNGs in between.
- **Music.** `synth.py` builds the whole score and sound design with numpy. `music.wav` is the mastered result (about -14 LUFS).

## Layout

```
src/world.js          renderer, compositor, post, motion blur
src/ch0_common.js     shared GLSL noise + builders (points, billboards, instancing)
src/chA..chE_*.js     the five worlds
src/page.html         page template (player UI)
tools/build.mjs       chapters -> index.html + render.html
tools/render.mjs      headless Chrome -> ffmpeg renderer (video or stills)
tools/final.mjs       full render + music -> damla.mp4
tools/grid.sh         contact sheet from stills
synth.py, music.wav   soundtrack
skills/beautiful-worlds/SKILL.md   the Claude Code skill (also in .claude/skills/)
```

## Credits

- Some techniques (shutter-accumulated motion blur, a pure time-to-picture page, raw-pixel capture into ffmpeg in resumable chunks, the bake/draw split described in the skill) were learned from [crossps/world-turtle-3js](https://github.com/crossps/world-turtle-3js) (MIT). No code was copied; the world, models, look and music here are original.
- Built with [three.js](https://threejs.org) (MIT), [Puppeteer](https://pptr.dev) and [ffmpeg](https://ffmpeg.org).

## License

MIT, see [LICENSE](LICENSE). Use it, remix it, make your own worlds.
