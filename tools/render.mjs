// Frame-exact renderer: headless Chrome draws each frame, raw RGBA goes straight into ffmpeg.
//   node tools/render.mjs video OUTDIR W H FPS T0 T1     -> OUTDIR/video.mp4 (2 s chunks, resumable)
//   node tools/render.mjs stills DIR W H t1 t2 ...        -> DIR/tXX.XX.png
// env: BLUR=n sub-frames per frame (motion blur, default 1)   SHUTTER=0.5 (fraction of a frame)
//      CHROME=/path/to/chrome   ANGLE=metal|d3d11|gl|vulkan|swiftshader (default: metal on macOS,
//      d3d11 on Windows, swiftshader on Linux)
import puppeteer from 'puppeteer-core';
import {spawn, execFileSync} from 'child_process';
import fs from 'fs'; import http from 'http'; import path from 'path';

let FF = 'ffmpeg';
try { execFileSync('ffmpeg', ['-version'], {stdio: 'ignore'}); } catch (e) { FF = (await import('ffmpeg-static')).default; }

const [mode, dir, W, H, ...rest] = process.argv.slice(2);
if (!mode || !dir) { console.log('usage: node tools/render.mjs video|stills OUTDIR W H ...'); process.exit(1); }
const w = +W, h = +H; fs.mkdirSync(dir, {recursive: true});
const NB = +(process.env.BLUR || 1), SH = +(process.env.SHUTTER || 0.5);

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const c = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'],
    win32: [process.env['PROGRAMFILES'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['PROGRAMFILES(X86)'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['LOCALAPPDATA'] + '\\Google\\Chrome\\Application\\chrome.exe'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  }[process.platform] || [];
  const f = c.find(p => p && fs.existsSync(p));
  if (!f) { console.error('Chrome not found. Install Google Chrome or set CHROME=/path/to/chrome'); process.exit(1); }
  return f;
}
const ANGLE = process.env.ANGLE || {darwin: 'metal', win32: 'd3d11'}[process.platform] || 'swiftshader';
const args = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', `--use-angle=${ANGLE}`];
if (ANGLE === 'swiftshader') args.push('--enable-unsafe-swiftshader', '--no-sandbox', '--disable-gpu-sandbox');

// tiny server: serves the repo, and receives raw frames by POST
let sink = null;
const root = process.cwd(); const T = {'.js': 'text/javascript', '.html': 'text/html'};
const srv = http.createServer((q, res) => {
  if (q.method === 'POST') {
    const bufs = []; q.on('data', d => bufs.push(d));
    q.on('end', () => { const ok = sink.write(Buffer.concat(bufs)); const done = () => { res.writeHead(200); res.end('ok'); }; if (ok) done(); else sink.once('drain', done); });
    return;
  }
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, {'content-type': T[path.extname(p)] || 'application/octet-stream'}); res.end(d); });
});
const port = 8000 + Math.floor(Math.random() * 900); await new Promise(r => srv.listen(port, r));

const b = await puppeteer.launch({executablePath: findChrome(), headless: 'new', protocolTimeout: 1200000, args});
const p = await b.newPage();
p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('[err]', e.message));
await p.setViewport({width: w, height: h});
await p.goto(`http://localhost:${port}/render.html?w=${w}&h=${h}&render=1`);
await p.waitForFunction('window.ready===true', {timeout: 600000});

if (mode === 'stills') {
  for (const t of rest) {
    const s = Date.now();
    const d = await p.evaluate((t, nb, sh) => { window.renderBlur(t, nb, sh); return document.querySelector('canvas').toDataURL('image/png'); }, +t, NB, SH / 60);
    fs.writeFileSync(`${dir}/t${(+t).toFixed(2).padStart(5, '0')}.png`, Buffer.from(d.split(',')[1], 'base64'));
    console.log('still', t, Date.now() - s, 'ms');
  }
} else {
  const [FPS, T0, T1] = rest.map(Number); const n = Math.round((T1 - T0) * FPS); const CH = 2 * FPS;
  const st = Date.now(); let done = 0;
  for (let c0 = 0; c0 < n; c0 += CH) {
    const c1 = Math.min(n, c0 + CH); const out = `${dir}/c${String(c0 / CH).padStart(3, '0')}.mp4`;
    // a chunk counts as finished only when its .ok marker exists (written after ffmpeg closed cleanly)
    if (fs.existsSync(out + '.ok') && fs.existsSync(out)) { console.log('skip', out); continue; }
    const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-',
      '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out], {stdio: ['pipe', 'ignore', 'inherit']});
    sink = ff.stdin;
    for (let i = c0; i < c1; i++) {
      await p.evaluate(async (t, nb, sh, port) => {
        window.renderBlur(t, nb, sh);
        const gl = document.querySelector('canvas').getContext('webgl2');
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; const px = new Uint8Array(W * H * 4);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        await fetch(`http://localhost:${port}/f`, {method: 'POST', body: px});
      }, T0 + i / FPS, NB, SH / FPS, port);
      done++; if (i % 30 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - st) / done / 1000).toFixed(2)} s/frame`);
    }
    ff.stdin.end(); const code = await new Promise(r => ff.on('close', r));
    if (code === 0) fs.writeFileSync(out + '.ok', '');
  }
  const list = fs.readdirSync(dir).filter(f => /^c\d+\.mp4$/.test(f)).sort().map(f => `file '${path.resolve(dir, f)}'`).join('\n');
  fs.writeFileSync(`${dir}/list.txt`, list);
  execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-c', 'copy', `${dir}/video.mp4`], {stdio: 'inherit'});
  console.log('video done', ((Date.now() - st) / 60000).toFixed(1), 'min');
}
await b.close(); srv.close();
