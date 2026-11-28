const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const WORKDIR = '/workspace/reels-grokbot-advogados';
const SCENE_URL = 'file://' + path.join(WORKDIR, 'scene.html');
const FPS = 30;
const DURATION = 120;
const TOTAL_FRAMES = FPS * DURATION; // 3600

async function main() {
  const isPreview = process.argv.includes('--preview');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--window-size=1080,1920'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(SCENE_URL, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  if (isPreview) {
    const sampleTimes = [2.5, 11.0, 26.0, 41.0, 49.0, 64.0, 86.0, 116.0];
    for (let i = 0; i < sampleTimes.length; i++) {
      const t = sampleTimes[i];
      await page.evaluate((time) => window.renderAt(time), t);
      const outPath = path.join(WORKDIR, `preview_${i + 1}_${t}s.png`);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log('Saved preview:', outPath);
    }
    await browser.close();
    return;
  }

  const outVideo = path.join(WORKDIR, 'video_silent.mp4');
  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-r', String(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-r', String(FPS),
    outVideo
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const startMs = Date.now();
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    await page.evaluate((time) => window.renderAt(time), t);
    const buf = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(buf)) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }
    if (f % 300 === 0 || f === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      console.log(`Frame ${f + 1}/${TOTAL_FRAMES} (${(t).toFixed(1)}s) — elapsed ${elapsed}s`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });

  await browser.close();
  console.log('Done:', outVideo);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
