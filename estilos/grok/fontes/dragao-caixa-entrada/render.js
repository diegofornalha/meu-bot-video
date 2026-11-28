const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const path = require('path');
const WORKDIR = '/workspace/reels-dragao-caixa-entrada';
const SCENE_URL = 'file://' + path.join(WORKDIR, 'scene.html');
const FPS = 30, DURATION = 120, TOTAL = FPS * DURATION;
async function main() {
  const args = process.argv.slice(2);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--window-size=1080,1920'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.error('PAGEERR', e.message));
  page.on('console', m => console.log('CONSOLE', m.text()));
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(SCENE_URL, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  if (args[0] === '--shots') {
    const times = args.slice(1).map(Number);
    for (const t of times) { await page.evaluate(x => window.renderAt(x), t);
      await page.screenshot({ path: path.join(WORKDIR, 'prev', `p_${t.toFixed(1)}.png`) }); }
    await browser.close(); return;
  }
  const f0 = Number(args[0]), f1 = Number(args[1]), out = args[2];
  const ff = spawn('ffmpeg', ['-y','-loglevel','error','-f','image2pipe','-vcodec','png','-r',String(FPS),'-i','-',
    '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-r',String(FPS),out], { stdio: ['pipe','inherit','inherit'] });
  const st = Date.now();
  for (let f = f0; f < f1; f++) {
    await page.evaluate(x => window.renderAt(x), f / FPS);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - f0) % 300 === 0) console.log(`[${out}] frame ${f}/${f1} ${((Date.now()-st)/1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  await browser.close(); console.log('done', out);
}
main().catch(e => { console.error(e); process.exit(1); });
