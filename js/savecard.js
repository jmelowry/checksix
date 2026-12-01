// Save card: a PNG whose lower half is a grid of cells encoding the state bytes.
// One bit per cell (dark / mint), 6px cells. Read back by sampling cell centres,
// scaled by image width, so it survives PNG round-trips and moderate resizing.
// Frame: "CHK6" (older cards: "LFO1") | flags u8 (1 = deflate-raw) | length u32 | crc32 u32 | payload
import { money, gateLabel, storyDone, exposure } from './logic.js';

const W = 1080, CARD_H = 560, CELL = 6, MARGIN = 30;
const COLS = Math.floor((W - MARGIN * 2) / CELL);
const HEADER = 13;
const DARK = '#0B0A12', MINT = '#2EF2C8';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

async function pipe(bytes, Stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
}
const canZip = typeof CompressionStream !== 'undefined';

async function frame(state) {
  const raw = new TextEncoder().encode(JSON.stringify(state));
  const body = canZip ? await pipe(raw, CompressionStream) : raw;
  const out = new Uint8Array(HEADER + body.length);
  const dv = new DataView(out.buffer);
  out.set([67, 72, 75, 54]); // CHK6
  dv.setUint8(4, canZip ? 1 : 0);
  dv.setUint32(5, body.length);
  dv.setUint32(9, crc32(body));
  out.set(body, HEADER);
  return out;
}

function drawCard(ctx, s, D, h) {
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, W, h);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#FF2E88'); g.addColorStop(.55, '#FF6A3D'); g.addColorStop(1, '#FFC93D');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 12);
  ctx.fillStyle = '#E8EAF0';
  ctx.font = '800 44px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('CHECK SIX', 60, 110);
  ctx.fillStyle = '#8A90A2';
  ctx.font = '500 28px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`SAVE CARD · ${new Date().toLocaleString()}`, 60, 160);
  const ex = exposure(s, D);
  const rows = [
    ['PROGRESS', storyDone(D, s.progress) ? 'STORY COMPLETE' : gateLabel(D, s.progress), '#E8EAF0'],
    ['PROTECTED', money(ex.prot), MINT],
    ['EXPOSED', money(ex.exp), ex.level === 'ok' ? '#E8EAF0' : '#EF4444'],
    ['TRACKED', `${s.inventory.length} items · ${s.saves.filter((x) => x.stamp).length}/15 slots`, '#E8EAF0'],
  ];
  rows.forEach(([k, v, c], i) => {
    const y = 250 + i * 70;
    ctx.fillStyle = '#8A90A2';
    ctx.font = '600 24px ui-monospace, Menlo, monospace';
    ctx.fillText(k, 60, y);
    ctx.fillStyle = c;
    ctx.font = '700 40px ui-monospace, Menlo, monospace';
    ctx.fillText(v, 330, y);
  });
  ctx.fillStyle = '#8A90A2';
  ctx.font = '500 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Restore: Check Six → ⋯ → Restore… → pick this image. Don\'t crop or screenshot it.', 60, CARD_H - 30);
}

export async function encodeCard(s, D) {
  const bytes = await frame(s);
  const bits = bytes.length * 8;
  const rows = Math.ceil(bits / COLS);
  const h = CARD_H + rows * CELL + MARGIN;
  const c = document.createElement('canvas');
  c.width = W; c.height = h;
  const ctx = c.getContext('2d');
  drawCard(ctx, s, D, h);
  ctx.fillStyle = MINT;
  for (let i = 0; i < bits; i++) {
    if ((bytes[i >> 3] >> (7 - (i & 7))) & 1) {
      ctx.fillRect(MARGIN + (i % COLS) * CELL, CARD_H + Math.floor(i / COLS) * CELL, CELL, CELL);
    }
  }
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

export async function decodeCard(blob) {
  const img = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height);
  const k = width / W;
  const bit = (i) => {
    const x = Math.floor((MARGIN + (i % COLS) * CELL + CELL / 2) * k);
    const y = Math.floor((CARD_H + Math.floor(i / COLS) * CELL + CELL / 2) * k);
    if (y >= height) throw new Error('Image is cropped or not a save card');
    const p = (y * width + x) * 4;
    return 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2] > 80 ? 1 : 0;
  };
  const readBytes = (start, n) => {
    const out = new Uint8Array(n);
    for (let b = 0; b < n; b++) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bit((start + b) * 8 + j);
      out[b] = v;
    }
    return out;
  };
  const head = readBytes(0, HEADER);
  if (!['CHK6', 'LFO1'].includes(String.fromCharCode(...head.slice(0, 4)))) throw new Error('Not a Check Six save card');
  const dv = new DataView(head.buffer);
  const len = dv.getUint32(5);
  const body = readBytes(HEADER, len);
  if (crc32(body) !== dv.getUint32(9)) throw new Error('Save card is damaged (checksum mismatch)');
  const raw = dv.getUint8(4) === 1 ? await pipe(body, DecompressionStream) : body;
  return JSON.parse(new TextDecoder().decode(raw));
}
