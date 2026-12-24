// Confere a zona segura do Reels em todo o filme (texto pousado fora das faixas e inteiro no quadro) e lista as marcas.
// Uso, da pasta do lemo-opuscar (a que tem core/render):  node <motor>/tools/zona.mjs <motor>
const { openDemo, closeServer } = await import(process.cwd() + '/core/render/page.mjs');
const { browser, page } = await openDemo(process.argv[2], { w: 1080, h: 1920 });
const r = await page.evaluate(() => ({ zona: window.zonaSegura(), dur: window.DUR, marcas: window.MARCAS }));
console.log('DUR', r.dur, 'MARCAS', JSON.stringify(r.marcas));
const fora = Object.entries(r.zona);
console.log(fora.length ? fora.map(([k, v]) => `FORA  ${k}  ${v.px} px (${v.lado}) em t=${v.t}`).join('\n') : 'zona segura: tudo dentro');
await browser.close(); closeServer();
