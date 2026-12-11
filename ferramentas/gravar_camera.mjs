// Grava simulador/camera.html em quadros PNG pelo Chrome sem janela (protocolo DevTools) e monta MP4 com ffmpeg.
// Uso: node ferramentas/gravar_camera.mjs <url-base> <pasta-saida> <ffmpeg> [fps]
// Cada cena: ?video=1&fila=N&cenario=X; o tempo anda pelo relógio manual window.__quadro(t).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const [base, saida, ffmpeg, fpsArg] = process.argv.slice(2);
const FPS = +(fpsArg || 30);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CENAS = [
  { fila: 0, cenario: 'proposto', ate: 30 },
  { fila: 3, cenario: 'todos', ate: 30 }
];
const PORTA = 9333;
mkdirSync(saida, { recursive: true });
const perfil = join(saida, '_perfil');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 50 && !alvo; i++) {
  await espera(200);
  try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

let n = 0;
for (const c of CENAS) {
  await cdp('Page.navigate', { url: `${base}/camera.html?video=1&fila=${c.fila}&cenario=${c.cenario}` });
  await espera(2500);
  const total = Math.round((c.ate + 4) * FPS) + FPS; // 4 s de vermelho + 1 s parado no fim
  for (let k = 0; k < total; k++) {
    const t = Math.min(c.ate + 4, k / FPS);
    await cdp('Runtime.evaluate', { expression: `window.__quadro(${t})` });
    const r = await cdp('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(saida, `q${String(n++).padStart(5, '0')}.png`), Buffer.from(r.result.data, 'base64'));
  }
}
ws.close(); chrome.kill();
await espera(500);
const video = join(saida, 'camera-real-e-simulado.mp4');
await new Promise((ok, erro) => {
  const f = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(saida, 'q%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', video], { stdio: 'inherit' });
  f.on('exit', (c) => (c === 0 ? ok() : erro(new Error('ffmpeg ' + c))));
});
console.log(`${n} quadros -> ${video}`);
try { rmSync(perfil, { recursive: true, force: true }); } catch {}
