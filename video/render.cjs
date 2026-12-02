#!/usr/bin/env node
/*
 * Exporte kayely-services.html en vidéo MP4 (1920x1080).
 *
 *   node video/render.cjs                      -> video/kayely-services.mp4 (30 i/s)
 *   node video/render.cjs --fps 60             -> autre cadence
 *   node video/render.cjs --stills 3,20,75     -> captures PNG seulement (contrôle)
 *   node video/render.cjs --audio musique.wav  -> ajoute une bande-son
 *
 * Prérequis : Playwright (Chromium) et ffmpeg.
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const FPS = +opt('fps', 30);
const OUT = path.resolve(opt('out', path.join(__dirname, 'kayely-services.mp4')));
const AUDIO = opt('audio', null);
const STILLS = opt('stills', null);
const PAGE = 'file://' + path.join(__dirname, 'kayely-services.html') + '?export';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(PAGE);
  await page.evaluate(() => document.fonts.ready);
  const duration = await page.evaluate(() => window.DURATION);

  if (STILLS) {
    for (const t of STILLS.split(',').map(Number)) {
      await page.evaluate(x => window.render(x), t);
      const f = path.join(opt('dir', __dirname), `still-${String(t).padStart(5, '0')}.png`);
      await page.screenshot({ path: f });
      console.log(f);
    }
    await browser.close();
    return;
  }

  const ff = ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-'];
  if (AUDIO) ff.push('-i', AUDIO);
  ff.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
  if (AUDIO) ff.push('-c:a', 'aac', '-b:a', '160k', '-shortest');
  ff.push(OUT);
  const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'ignore', 'inherit'] });

  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate(x => window.render(x), i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
    if (i % (FPS * 5) === 0) process.stdout.write(`\r${(i / FPS).toFixed(0)} s / ${duration} s`);
  }
  enc.stdin.end();
  await new Promise((res, rej) => enc.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  await browser.close();
  console.log('\nVidéo : ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
