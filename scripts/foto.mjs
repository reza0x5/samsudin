// Membersihkan foto asli di foto/ lalu menyimpannya ke src/assets/ sebagai WebP.
// Jalankan ulang setelah menambah foto: node scripts/foto.mjs
// Semua koordinat memakai ukuran foto yang sisi terpanjangnya 1000px.
import sharp from 'sharp';

const FOTO = {
  // potong: [x, y, lebar, tinggi] | wajah: oval mosaik [x1,y1,x2,y2]
  // kotak: kotak mosaik | pelat: poligon solid
  testi: { potong: [0, 0, 718, 718], wajah: [[320, 172, 384, 250]], kotak: [[245, 92, 284, 115]] },
  testi2: { potong: [0, 0, 750, 750], wajah: [[208, 172, 286, 282]], kotak: [[174, 236, 210, 274]], pelat: ['281,553 428,550 430,615 283,616'] },
  testi3: { potong: [100, 155, 590, 590], wajah: [[494, 314, 562, 404], [466, 360, 497, 404]], kotak: [[324, 437, 360, 460]], pelat: ['336,603 438,605 436,648 336,645'] },
  testi4: { potong: [115, 190, 548, 548], wajah: [[354, 254, 422, 350]], kotak: [[232, 188, 272, 222], [257, 226, 274, 278], [604, 322, 750, 450], [618, 672, 750, 750]], pelat: ['208,577 248,622 226,661 193,612'] },
  testi5: { potong: [205, 365, 390, 390], wajah: [[320, 382, 366, 446]], pelat: ['356,578 426,581 426,616 356,613'] },
  testi6: { potong: [2, 4, 712, 712], wajah: [[348, 114, 420, 210]], pelat: ['390,375 470,356 484,405 405,430'] },
  testi7: { potong: [20, 0, 682, 682], wajah: [[320, 80, 390, 172], [442, 78, 502, 166]] },
  testi8: { potong: [0, 0, 526, 526], wajah: [[160, 102, 216, 176]] },
  testi9: { potong: [130, 200, 700, 700], wajah: [[316, 402, 396, 516]], kotak: [[557, 281, 590, 307], [602, 276, 650, 328], [706, 290, 743, 324]] },
  testi10: { potong: [20, 60, 830, 830], wajah: [[446, 196, 528, 306]], kotak: [[26, 163, 148, 228], [303, 146, 446, 262], [493, 156, 540, 250]], pelat: ['348,503 389,496 392,520 356,529'] },
  temaptkerja: { potong: [0, 190, 750, 500], kotak: [[414, 648, 446, 676], [500, 645, 536, 676]] },
};

async function mosaik(buf, s, [x1, y1, x2, y2], oval) {
  const [left, top] = [Math.round(x1 * s), Math.round(y1 * s)];
  const [width, height] = [Math.round((x2 - x1) * s), Math.round((y2 - y1) * s)];
  const n = oval ? 6 : 4;
  const kecil = await sharp(buf).extract({ left, top, width, height }).resize(n, Math.max(2, Math.round((n * height) / width)), { fit: 'fill' }).png().toBuffer();
  let blok = sharp(kecil).resize(width, height, { kernel: 'nearest', fit: 'fill' }).ensureAlpha();
  if (oval) blok = blok.composite([{ input: Buffer.from(`<svg width="${width}" height="${height}"><ellipse cx="50%" cy="50%" rx="50%" ry="50%"/></svg>`), blend: 'dest-in' }]);
  return { input: await blok.png().toBuffer(), left, top };
}

for (const [nama, { potong, wajah = [], kotak = [], pelat = [] }] of Object.entries(FOTO)) {
  const buf = await sharp(`foto/${nama}.jpg`).rotate().png().toBuffer();
  const { width, height } = await sharp(buf).metadata();
  const s = Math.max(1, Math.max(width, height) / 1000);
  const lapisan = [
    ...(await Promise.all(kotak.map((k) => mosaik(buf, s, k, false)))),
    ...(await Promise.all(wajah.map((w) => mosaik(buf, s, w, true)))),
    { input: Buffer.from(`<svg width="${width}" height="${height}"><g transform="scale(${s})" fill="#f4f1e6">${pelat.map((p) => `<polygon points="${p}"/>`).join('')}</g></svg>`), left: 0, top: 0 },
  ];
  const bersih = await sharp(buf).composite(lapisan).png().toBuffer();
  const [left, top, w, h] = potong.map((v) => Math.floor(v * s));
  await sharp(bersih)
    .extract({ left, top, width: Math.min(w, width - left), height: Math.min(h, height - top) })
    .resize({ width: 1100, withoutEnlargement: true })
    .webp({ quality: 88 }) // metadata (termasuk GPS) tidak ikut disimpan
    .toFile(nama === 'temaptkerja' ? 'src/assets/dealer.webp' : `src/assets/serah/${nama}.webp`);
}

// Potret: latar merah polos dijadikan transparan. Orangnya tidak diubah.
{
  const { data, info } = await sharp('foto/samsudin.jpeg').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const LATAR = [230, 2, 8];
  const merah = (p) => data[p * 4] - Math.max(data[p * 4 + 1], data[p * 4 + 2]);
  // Merah terang, atau merah gelap di bawah area wajah (bayangan di dekat siku).
  const calon = (p) => merah(p) > 165 || (p > w * h * 0.7 && merah(p) > 70 && Math.max(data[p * 4 + 1], data[p * 4 + 2]) < 30);
  // Hanya yang tersambung ke tepi foto yang dihapus, supaya wajah tidak ikut berlubang.
  const latar = new Uint8Array(w * h);
  const antre = [];
  const tambah = (p) => { if (!latar[p] && calon(p)) { latar[p] = 1; antre.push(p); } };
  for (let x = 0; x < w; x++) { tambah(x); tambah((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { tambah(y * w); tambah(y * w + w - 1); }
  while (antre.length) {
    const p = antre.pop(), x = p % w;
    if (x > 0) tambah(p - 1);
    if (x < w - 1) tambah(p + 1);
    if (p >= w) tambah(p - w);
    if (p < w * (h - 1)) tambah(p + w);
  }
  const dekatLatar = (p) => {
    const x = p % w, y = (p - x) / w;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && latar[ny * w + nx]) return true;
    }
    return false;
  };
  const alfa = Float32Array.from({ length: w * h }, (_, p) => (latar[p] ? 0 : dekatLatar(p) ? Math.max(0, Math.min(1, 1 - merah(p) / 200)) : 1));
  for (let p = 0; p < w * h; p++) {
    const a = alfa[p] < 0.25 ? 0 : alfa[p];
    if (a > 0 && a < 1) for (let c = 0; c < 3; c++) data[p * 4 + c] = Math.max(0, Math.min(255, (data[p * 4 + c] - (1 - a) * LATAR[c]) / a));
    data[p * 4 + 3] = Math.round(a * 255);
  }
  await sharp(data, { raw: info }).webp({ quality: 90 }).toFile('src/assets/samsudin.webp');
}
