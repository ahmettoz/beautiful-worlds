// npm run render  ->  damla.mp4  (1920x1080, 60 fps, motion blur, music)
// env: NAME=out.mp4  W=1920 H=1080 FPS=60  BLUR=6 (sub-frames per frame; 1 = fast, no motion blur)
import {execFileSync} from 'child_process';
let FF = 'ffmpeg';
try { execFileSync('ffmpeg', ['-version'], {stdio: 'ignore'}); } catch (e) { FF = (await import('ffmpeg-static')).default; }
const E = process.env, NAME = E.NAME || 'damla.mp4';
execFileSync('node', ['tools/build.mjs'], {stdio: 'inherit'});
const t0 = Date.now();
execFileSync('node', ['tools/render.mjs', 'video', 'out', E.W || '1920', E.H || '1080', E.FPS || '60', '0', '48'],
  {stdio: 'inherit', env: {...E, BLUR: E.BLUR || '6', SHUTTER: '0.5'}});
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', 'out/video.mp4', '-i', 'music.wav', '-map', '0:v', '-map', '1:a',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', NAME], {stdio: 'inherit'});
console.log('DONE in', ((Date.now() - t0) / 60000).toFixed(1), 'min ->', NAME);
