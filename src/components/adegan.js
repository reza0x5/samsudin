// Adegan 3D untuk lima langkah beli motor. Semua model dibuat dari bentuk dasar, tanpa file 3D.
// Satuan kira-kira meter, lantai di y = 0. Motor menghadap +x, orang menghadap +z.
import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight,
  InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  QuadraticBezierCurve3, Quaternion, Raycaster, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry,
  TubeGeometry, Vector2, Vector3, WebGLRenderer, Color,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const BIRU = '#0b1f5e', PUTIH = '#ffffff', KUNING = '#ffc629', GELAP = '#1d2230', ABU = '#aab3c8', MERAH = '#c8202f';

const v = (x, y, z) => new Vector3(x, y, z);
const bahan = (color, roughness = 0.6, lain) => new MeshStandardMaterial({ color, roughness, ...lain });
const jala = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const kotak = (w, h, d, mat, x, y, z, r = 0.03) => jala(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
const bola = (r, mat, x, y, z) => jala(new SphereGeometry(r, 28, 20), mat, x, y, z);
const silinder = (r, h, mat, x, y, z, r2 = r) => jala(new CylinderGeometry(r, r2, h, 40), mat, x, y, z);
const batang = (a, b, r, mat) => {
  const m = jala(new CapsuleGeometry(r, a.distanceTo(b), 6, 14), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
  return m;
};
// Siluet samping yang diberi tebal, dipakai untuk bodi motor dan atap rumah.
const siluet = (gambar, tebal, mat, tumpul = 0.04) => {
  const s = new Shape();
  gambar(s);
  const geo = new ExtrudeGeometry(s, { depth: tebal, bevelSize: tumpul, bevelThickness: tumpul, bevelSegments: 5, curveSegments: 20 });
  geo.translate(0, 0, -tebal / 2);
  return jala(geo, mat);
};
const grup = (...isi) => { const g = new Group(); g.add(...isi); return g; };

const halus = (a, b, t) => MathUtils.smoothstep(t, a, b);
const pantul = (a, b, t) => { // muncul sedikit melewati ukuran akhir, lalu kembali
  const x = MathUtils.clamp((t - a) / (b - a), 0, 1) - 1;
  return Math.max(0.001, 1 + 2.7 * x ** 3 + 1.7 * x ** 2);
};

const huruf = (nama) => getComputedStyle(document.documentElement).getPropertyValue(nama);
function layar(w, h, lebar, tinggi, gambar, transparan = false) {
  const kanvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const map = new CanvasTexture(kanvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const m = new Mesh(new PlaneGeometry(lebar, tinggi), new MeshBasicMaterial({ map, transparent: transparan }));
  m.gambar = (...arg) => { const c = kanvas.getContext('2d'); c.clearRect(0, 0, w, h); gambar(c, huruf('--font-utama'), huruf('--font-label'), ...arg); map.needsUpdate = true; };
  m.gambar();
  return m;
}

function buatMotor(cat) {
  const hitam = bahan(GELAP, 0.55), karet = bahan('#15171f', 0.9), logam = bahan('#c9cfdd', 0.3), g = new Group();
  const roda = [-0.64, 0.66].map((x) => {
    const r = grup(jala(new TorusGeometry(0.225, 0.075, 16, 40), karet), jala(new TorusGeometry(0.15, 0.018, 10, 32), logam));
    r.add(...[0, 1, 2, 3, 4].map((i) => batang(v(0, 0, 0), v(Math.cos(i * 1.2566) * 0.15, Math.sin(i * 1.2566) * 0.15, 0), 0.016, logam)));
    const as = silinder(0.05, 0.16, logam);
    as.rotation.x = Math.PI / 2;
    r.add(as);
    r.position.set(x, 0.3, 0);
    g.add(r);
    return r;
  });
  g.add(
    // bodi belakang, dek, tameng depan
    siluet((s) => { s.moveTo(-1.02, 0.84); s.quadraticCurveTo(-0.5, 0.86, -0.06, 0.74); s.quadraticCurveTo(0.02, 0.6, -0.02, 0.42); s.lineTo(-0.26, 0.4); s.quadraticCurveTo(-0.36, 0.68, -0.66, 0.66); s.quadraticCurveTo(-0.9, 0.68, -1.02, 0.84); }, 0.24, cat, 0.05),
    siluet((s) => { s.moveTo(-0.1, 0.36); s.lineTo(0.36, 0.36); s.quadraticCurveTo(0.44, 0.38, 0.46, 0.46); s.lineTo(0.36, 0.45); s.lineTo(-0.1, 0.45); }, 0.3, hitam, 0.03),
    siluet((s) => { s.moveTo(0.36, 0.42); s.quadraticCurveTo(0.5, 0.42, 0.55, 0.62); s.quadraticCurveTo(0.56, 0.86, 0.4, 1.08); s.lineTo(0.3, 1.08); s.quadraticCurveTo(0.4, 0.8, 0.36, 0.42); }, 0.3, cat, 0.05),
    siluet((s) => { s.moveTo(-0.96, 0.92); s.quadraticCurveTo(-0.6, 0.88, -0.44, 0.86); s.quadraticCurveTo(-0.2, 0.8, -0.02, 0.84); s.quadraticCurveTo(0, 0.88, -0.06, 0.9); s.quadraticCurveTo(-0.36, 0.9, -0.48, 0.96); s.quadraticCurveTo(-0.8, 1.02, -0.96, 0.98); }, 0.2, hitam, 0.04),
    batang(v(0.44, 0.95, 0.09), v(0.66, 0.3, 0.1), 0.026, logam), batang(v(0.44, 0.95, -0.09), v(0.66, 0.3, -0.1), 0.026, logam),
    kotak(0.46, 0.2, 0.2, hitam, -0.42, 0.34, 0, 0.07),
    batang(v(-0.3, 0.27, 0.17), v(-0.5, 0.29, 0.19), 0.035, logam), batang(v(-0.55, 0.3, 0.19), v(-0.98, 0.42, 0.19), 0.062, hitam),
    // setang, spion
    batang(v(0.3, 1.16, -0.33), v(0.3, 1.16, 0.33), 0.022, logam), batang(v(0.29, 1.16, 0.22), v(0.28, 1.15, 0.36), 0.034, karet), batang(v(0.29, 1.16, -0.22), v(0.28, 1.15, -0.36), 0.034, karet),
    kotak(0.05, 0.13, 0.24, bahan(PUTIH, 0.8), -1.07, 0.62, 0, 0.01),
    kotak(0.05, 0.07, 0.2, bahan(MERAH, 0.3, { emissive: MERAH, emissiveIntensity: 0.5 }), -1.06, 0.8, 0, 0.02),
  );
  const kepala = bola(0.15, cat, 0.38, 1.12, 0);
  kepala.scale.set(1, 0.82, 1.25);
  const lampu = bola(0.085, bahan('#fffbe8', 0.2, { emissive: '#fff3c4', emissiveIntensity: 0.7 }), 0.49, 1.11, 0);
  lampu.scale.set(0.55, 1, 1.5);
  const spakbor = jala(new TorusGeometry(0.325, 0.05, 12, 30, 2), cat, 0.66, 0.3, 0);
  spakbor.scale.z = 1.9;
  spakbor.rotation.z = 0.6;
  g.add(kepala, lampu, spakbor);
  for (const z of [-0.25, 0.25]) {
    const kaca = silinder(0.058, 0.02, hitam, 0.26, 1.37, z * 1.22);
    kaca.rotation.z = Math.PI / 2 - 0.2;
    g.add(batang(v(0.3, 1.17, z), v(0.27, 1.34, z * 1.2), 0.012, hitam), kaca);
  }
  return { g, roda };
}

function buatOrang(baju, celana, { helm, duduk } = {}) {
  const kulit = bahan('#c58a63', 0.65), kain = bahan(baju, 0.85), bawah = bahan(celana, 0.85), gelap = bahan('#1b191d', 0.6), g = new Group();
  g.add(jala(new CapsuleGeometry(0.19, 0.2, 8, 24), kain, 0, 0.9, 0), jala(new CapsuleGeometry(0.172, 0.1, 8, 24), bawah, 0, 0.68, 0), silinder(0.06, 0.12, kulit, 0, 1.2, 0));
  for (const s of [-1, 1]) {
    if (duduk) g.add(batang(v(s * 0.1, 0.58, 0.02), v(s * 0.15, 0.5, 0.38), 0.085, bawah), batang(v(s * 0.15, 0.5, 0.38), v(s * 0.13, 0.18, 0.5), 0.07, bawah), kotak(0.12, 0.09, 0.24, gelap, s * 0.13, 0.12, 0.56, 0.04));
    else g.add(batang(v(s * 0.1, 0.16, 0), v(s * 0.1, 0.6, 0), 0.08, bawah), kotak(0.13, 0.1, 0.25, gelap, s * 0.1, 0.05, 0.04, 0.045));
  }
  const tangan = [-1, 1].map((s) => {
    const t = duduk
      ? grup(batang(v(0, 0, 0), v(s * 0.1, -0.2, 0.3), 0.058, kain), batang(v(s * 0.1, -0.2, 0.3), v(s * 0.07, -0.22, 0.62), 0.045, kulit))
      : grup(batang(v(0, 0, 0), v(s * 0.04, -0.2, 0), 0.06, kain), batang(v(s * 0.04, -0.2, 0), v(s * 0.05, -0.4, 0.03), 0.045, kulit), bola(0.062, kulit, s * 0.05, -0.46, 0.03));
    t.position.set(s * 0.21, 1.04, 0);
    g.add(t);
    return t;
  });
  const kepala = grup(bola(0.19, kulit));
  kepala.position.y = 1.42;
  const rambut = jala(new SphereGeometry(helm ? 0.235 : 0.202, 32, 20, 0, Math.PI * 2, 0, Math.PI * (helm ? 0.6 : 0.5)), helm ? bahan(KUNING, 0.35) : gelap, 0, 0.02, -0.015);
  rambut.rotation.x = helm ? -0.42 : -0.35;
  kepala.add(rambut);
  for (const s of [-1, 1]) {
    const mata = bola(0.019, gelap, s * 0.068, 0.005, 0.178);
    mata.scale.y = 1.35;
    kepala.add(mata, bola(0.035, kulit, s * 0.19, -0.01, 0));
  }
  const senyum = jala(new TorusGeometry(0.052, 0.009, 8, 20, Math.PI), bahan('#7c3a2a'), 0, -0.05, 0.175);
  senyum.rotation.z = Math.PI;
  kepala.add(senyum);
  g.add(kepala);
  return { g, tangan, kepala };
}

export async function mulai(canvas, { potret, tenang, onBayar }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  await document.fonts.ready;
  const wajah = Object.assign(new Image(), { src: potret });
  await wajah.decode().catch(() => {});

  const scene = new Scene();
  const kamera = new PerspectiveCamera(34, 1, 0.1, 60);
  const matahari = new DirectionalLight('#fff6e4', 2.6);
  matahari.position.set(3, 6, 5);
  matahari.castShadow = true;
  matahari.shadow.mapSize.set(1024, 1024);
  matahari.shadow.normalBias = 0.03;
  Object.assign(matahari.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 18 });
  const lantai = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.2, color: BIRU }));
  lantai.rotation.x = -Math.PI / 2;
  lantai.receiveShadow = true;
  scene.add(matahari, new HemisphereLight('#ffffff', '#b9c6f2', 1.9), lantai);

  const cat = bahan('#2350d8', 0.28);
  const biru = bahan(BIRU), putih = bahan(PUTIH, 0.7), kuning = bahan(KUNING, 0.5);

  /* 1. Konsultasi: chat muncul satu per satu */
  const CHAT = [['Halo Pak Samsudin, saya mau tanya motor.', true], ['Boleh. Motornya mau dipakai untuk apa?', false], ['Buat harian, Pak.', true]];
  const chat = layar(560, 1080, 0.96, 1.85, (c, f, l, jumlah = 0) => {
    c.fillStyle = '#e9eefc'; c.fillRect(0, 0, 560, 1080);
    c.fillStyle = BIRU; c.fillRect(0, 0, 560, 170);
    c.save(); c.beginPath(); c.arc(92, 92, 50, 0, 7); c.fillStyle = KUNING; c.fill(); c.clip();
    if (wajah.naturalWidth) c.drawImage(wajah, wajah.naturalWidth * 0.2, 0, wajah.naturalWidth * 0.62, wajah.naturalHeight * 0.62, 38, 42, 108, 108);
    c.restore();
    c.fillStyle = PUTIH; c.font = `600 44px ${f}`; c.fillText('Pak Samsudin', 164, 88);
    c.font = `34px ${l}`; c.fillText('Permata Motor', 164, 128);
    let y = 220;
    for (const [teks, saya] of CHAT.slice(0, jumlah)) {
      c.font = `400 40px ${f}`;
      const baris = teks.split(' ').reduce((a, k) => { const uji = a.at(-1) ? `${a.at(-1)} ${k}` : k; if (c.measureText(uji).width > 360) a.push(k); else a[a.length - 1] = uji; return a; }, ['']);
      const w = Math.max(...baris.map((b) => c.measureText(b).width)) + 56, h = baris.length * 50 + 40, x = saya ? 536 - w : 24;
      c.fillStyle = saya ? KUNING : PUTIH; c.fillRect(x, y, w, h);
      c.strokeStyle = BIRU; c.lineWidth = 3; c.strokeRect(x, y, w, h);
      c.fillStyle = BIRU; baris.forEach((b, i) => c.fillText(b, x + 28, y + 58 + i * 50));
      y += h + 28;
    }
    c.fillStyle = PUTIH; c.fillRect(24, 970, 512, 86); c.strokeRect(24, 970, 512, 86);
    c.fillStyle = '#6a78a8'; c.font = `400 36px ${f}`; c.fillText('Tulis pesan', 54, 1025);
  });
  chat.position.z = 0.056;
  const hp = grup(kotak(1.08, 2.02, 0.1, biru, 0, 0, 0, 0.07), chat);
  const sales1 = buatOrang('#f7f8fc', BIRU);
  sales1.g.position.set(1.02, 0, 0.1);
  sales1.g.rotation.y = -0.3;
  const konsultasi = grup(hp, sales1.g);
  let chatTampil = -1;

  /* 2. Pilih motor: panggung putar */
  const motor2 = buatMotor(cat);
  const putar = grup(motor2.g, silinder(1.18, 0.05, kuning, 0, -0.025, 0));
  putar.position.y = 0.2;
  const pilihMotor = grup(putar, silinder(1.3, 0.15, biru, 0, 0.075, 0), silinder(1.24, 0.02, putih, 0, 0.155, 0));

  /* 3. Cara bayar: uang, kalender, ikatan padi */
  const uang = new Group();
  for (let i = 0; i < 5; i++) { const u = kotak(0.62, 0.055, 0.32, bahan(i % 2 ? '#8fc7a2' : '#6fb389', 0.8), 0, 0.03 + i * 0.06, -0.08, 0.015); u.rotation.y = (i % 3 - 1) * 0.09; uang.add(u); }
  uang.add(kotak(0.12, 0.31, 0.34, putih, 0, 0.16, -0.08, 0.02), ...[0, 1, 2, 3].map((i) => silinder(0.1, 0.04, kuning, 0.2, 0.025 + i * 0.045, 0.24)), silinder(0.1, 0.04, kuning, -0.06, 0.025, 0.27));
  const petak = Array.from({ length: 12 }, (_, i) => kotak(0.12, 0.1, 0.03, bahan('#d7def2', 0.8), -0.24 + (i % 4) * 0.16, 0.42 - Math.floor(i / 4) * 0.14, 0.05, 0.01));
  const kalender = grup(kotak(0.76, 0.74, 0.07, putih, 0, 0.37, 0), kotak(0.76, 0.17, 0.085, biru, 0, 0.66, 0), ...petak, ...[-0.2, 0.2].map((x) => batang(v(x, 0.7, 0), v(x, 0.8, 0), 0.02, bahan(ABU, 0.3))));
  kalender.rotation.x = -0.08;
  const padi = new Group(), tangkai = bahan('#a8a13a', 0.8), bulir = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, r = 0.2 + (i % 3) * 0.07, ujung = v(Math.cos(a) * r * 1.7, 0.62 + (i % 2) * 0.08, Math.sin(a) * r * 1.4);
    const kurva = new QuadraticBezierCurve3(v(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06), v(Math.cos(a) * 0.08, 0.95, Math.sin(a) * 0.08), ujung);
    padi.add(jala(new TubeGeometry(kurva, 16, 0.011, 6), tangkai));
    for (let j = 0; j < 13; j++) { const p = kurva.getPoint(0.56 + j * 0.036), s = (j % 3 - 1) * 0.024; bulir.push([p.x + s, p.y - Math.abs(s) * 0.4, p.z + ((j * 2) % 3 - 1) * 0.024]); }
  }
  const butir = new InstancedMesh(new SphereGeometry(0.026, 8, 6), bahan('#e3a81c', 0.6), bulir.length);
  bulir.forEach(([x, y, z], i) => butir.setMatrixAt(i, new Matrix4().makeScale(0.85, 1.55, 0.85).setPosition(x, y, z)));
  butir.castShadow = true;
  padi.add(butir, silinder(0.075, 0.07, bahan(MERAH, 0.7), 0, 0.3, 0));
  const alas = [['Cash', uang], ['Kredit', kalender], ['Musiman', padi]].map(([nama, benda], i) => {
    const papan = layar(384, 120, 0.8, 0.25, (c, f) => { c.fillStyle = BIRU; c.fillRect(0, 0, 384, 120); c.fillStyle = PUTIH; c.font = `600 66px ${f}`; c.textAlign = 'center'; c.fillText(nama, 192, 82); });
    papan.position.set(0, 0.17, 0.545);
    const atas = silinder(0.5, 0.06, bahan(PUTIH, 0.6), 0, 0.37, 0);
    benda.position.y = 0.4;
    const g = grup(kotak(1.08, 0.36, 1.08, putih, 0, 0.17, 0, 0.04), atas, benda, papan);
    g.position.x = (i - 1) * 1.3;
    g.userData.bayar = i;
    return { g, benda, atas, naik: 0 };
  });
  const caraBayar = grup(...alas.map((a) => a.g));

  /* 4. Urus berkas: dicentang satu per satu, lalu dicap */
  const centang = [], papanBerkas = grup(kotak(1.56, 2.06, 0.09, biru, 0, 1.03, 0, 0.06), kotak(1.34, 1.72, 0.03, putih, 0, 0.96, 0.055, 0.01), kotak(0.5, 0.17, 0.1, bahan(ABU, 0.3), 0, 1.93, 0.07, 0.04));
  [1.5, 1.14, 0.78].forEach((y) => {
    const c = grup(batang(v(-0.075, 0.005, 0), v(-0.02, -0.055, 0), 0.02, bahan('#1f9d55')), batang(v(-0.02, -0.055, 0), v(0.09, 0.075, 0), 0.02, bahan('#1f9d55')));
    c.position.set(-0.44, y, 0.11);
    centang.push(c);
    papanBerkas.add(kotak(0.22, 0.22, 0.02, bahan('#dfe6fb', 0.8), -0.44, y, 0.075, 0.01), kotak(0.66, 0.06, 0.012, bahan(BIRU), 0.13, y + 0.045, 0.074, 0.005), kotak(0.46, 0.045, 0.012, bahan(ABU), 0.03, y - 0.055, 0.074, 0.005), c);
  });
  const bekasCap = layar(420, 170, 0.74, 0.3, (c, f) => { c.strokeStyle = c.fillStyle = MERAH; c.lineWidth = 12; c.strokeRect(10, 10, 400, 150); c.font = `600 80px ${f}`; c.textAlign = 'center'; c.fillText('LENGKAP', 210, 113); }, true);
  bekasCap.position.set(0.18, 0.4, 0.08);
  bekasCap.rotation.z = 0.12;
  const cap = grup(kotak(0.78, 0.34, 0.1, bahan(MERAH), 0, 0, 0.06, 0.03), batang(v(0, 0, 0.12), v(0, 0, 0.36), 0.05, bahan('#8a5a34')), bola(0.1, bahan('#8a5a34'), 0, 0, 0.44));
  cap.rotation.z = 0.12;
  papanBerkas.add(bekasCap, cap);
  papanBerkas.position.x = 0.42;
  papanBerkas.rotation.set(-0.1, -0.14, 0);
  const sales4 = buatOrang('#f7f8fc', BIRU);
  sales4.g.position.set(-1.0, 0, 0.35);
  sales4.g.rotation.y = 0.35;
  const berkas = grup(papanBerkas, sales4.g);

  /* 5. Motor diantar sampai depan rumah */
  const motor5 = buatMotor(cat);
  const sales5 = buatOrang('#f7f8fc', BIRU, { helm: true, duduk: true });
  sales5.g.position.set(-0.4, 0.36, 0);
  sales5.g.rotation.y = Math.PI / 2;
  const jalan = grup(motor5.g, sales5.g);
  const pembeli = buatOrang(KUNING, '#3c4a7d');
  pembeli.g.position.set(1.5, 0, 0.1);
  pembeli.g.rotation.y = -0.6;
  const dinding = bahan('#fdfdfb', 0.9), kaca = bahan('#a9c4f5', 0.3), daun = bahan('#4f9d69', 0.9), kayu = bahan('#8a5a34', 0.9);
  const rumah = grup(
    kotak(2.7, 1.5, 1.7, dinding, 0, 0.75, 0, 0.03), kotak(2.9, 0.12, 2.3, bahan('#d7def2', 0.9), 0, 0.06, 0.25, 0.02),
    siluet((s) => { s.moveTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(0, 0.85); }, 1.95, bahan('#d8562f', 0.85), 0.03),
    kotak(0.6, 1.08, 0.06, biru, 0.1, 0.66, 0.86, 0.02), bola(0.035, kuning, 0.31, 0.66, 0.91),
    ...[-0.8, 0.88].flatMap((x) => [kotak(0.62, 0.62, 0.05, biru, x, 0.88, 0.86, 0.02), kotak(0.5, 0.5, 0.05, kaca, x, 0.88, 0.875, 0.01), kotak(0.03, 0.5, 0.06, biru, x, 0.88, 0.88, 0.005)]),
  );
  rumah.children[2].position.y = 1.52;
  rumah.position.set(0.85, 0, -1.5);
  const pohon = (x, z, s) => { const p = grup(batang(v(0, 0, 0), v(0, 0.8, 0), 0.07, kayu), bola(0.42, daun, 0, 1.15, 0), bola(0.3, daun, 0.28, 0.98, 0.08), bola(0.3, daun, -0.26, 1, 0.05)); p.position.set(x, 0, z); p.scale.setScalar(s); return p; };
  const antar = grup(
    kotak(10.4, 0.24, 5.2, bahan('#93cda0', 0.95), 0, -0.13, 0, 0.1), kotak(10.42, 0.02, 1.35, bahan('#59627f', 0.95), 0, 0.0, 0.95, 0.005),
    ...Array.from({ length: 9 }, (_, i) => kotak(0.5, 0.012, 0.07, putih, -4.6 + i * 1.15, 0.013, 0.95, 0.004)),
    rumah, pohon(-1.5, -1.5, 1.15), pohon(-3.3, -1.2, 0.95), pohon(3.4, -1.3, 1.25), jalan, pembeli.g,
  );
  const WARNA = [KUNING, BIRU, PUTIH, MERAH, '#2350d8'].map((w) => new Color(w));
  const konfeti = new InstancedMesh(new BoxGeometry(0.075, 0.045, 0.008), new MeshBasicMaterial(), 70);
  for (let i = 0; i < 70; i++) konfeti.setColorAt(i, WARNA[i % 5]);
  konfeti.frustumCulled = false;
  antar.add(konfeti);

  const ADEGAN = [konsultasi, pilihMotor, caraBayar, berkas, antar];
  // [posisi kamera, titik yang dilihat]
  const KAMERA = [[v(0.1, 1.35, 5), v(0.22, 1.02, 0)], [v(0, 1.7, 4.7), v(0, 0.78, 0)], [v(0, 2, 5.7), v(0, 0.52, 0)], [v(0, 1.4, 5.3), v(-0.02, 1.0, 0)], [v(-0.5, 2.2, 7.2), v(0.25, 0.85, 0)]];
  scene.add(...ADEGAN);

  let kini = 0, waktu = 0, bayar = 0;
  const arah = { x: 0, y: 0 };
  const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(1, 1, 1), sumbu = v(0.5, 0.7, 0.5).normalize();
  const melambai = (o, t, besar = 1) => { o.tangan[0].rotation.z = -2.5 * besar + Math.sin(t * 7) * 0.22 * besar; o.kepala.rotation.z = Math.sin(t * 2) * 0.05; };

  const GERAK = [
    (t, hidup) => {
      const jumlah = [0.5, 1.6, 2.8].filter((x) => t > x).length;
      if (jumlah !== chatTampil) chat.gambar((chatTampil = jumlah));
      const masuk = pantul(0, 0.7, t);
      hp.scale.setScalar(masuk);
      hp.position.set(-0.42, 1.08 + Math.sin(hidup * 1.3) * 0.02, 0);
      hp.rotation.set(-0.05, 0.2 + Math.sin(hidup * 0.8) * 0.05 + (1 - halus(0, 0.9, t)) * -1.4, 0);
      sales1.g.scale.setScalar(pantul(0.25, 0.9, t) * 1.12);
      melambai(sales1, hidup, halus(0.8, 1.2, t));
    },
    (t, hidup) => {
      // Mengayun di sekitar tampak samping-depan, sudut yang paling jelas bentuk motornya.
      putar.rotation.y = -0.42 + Math.sin(hidup * 0.6) * 0.5 + arah.x * 0.9 + (1 - halus(0, 1.4, t)) * -3.4;
      motor2.g.scale.setScalar(pantul(0, 0.8, t) * 1.12);
      motor2.g.position.y = (1 - halus(0, 0.7, t)) * 0.7;
    },
    (t, hidup, dt) => alas.forEach((a, i) => {
      const dipilih = i === bayar;
      a.naik += ((dipilih ? 1 : 0) - a.naik) * (tenang ? 1 : Math.min(1, dt * 8));
      a.g.position.y = (1 - halus(i * 0.15, 0.6 + i * 0.15, t)) * -1.2;
      a.g.scale.setScalar(pantul(i * 0.15, 0.7 + i * 0.15, t));
      a.benda.position.y = 0.4 + a.naik * (0.2 + Math.sin(hidup * 2.4) * 0.03);
      a.benda.scale.setScalar(0.92 + a.naik * 0.33);
      a.benda.rotation.y = dipilih && !tenang ? Math.sin(hidup * 1.2) * 0.45 : a.benda.rotation.y * 0.9;
      a.atas.material.color.set(dipilih ? KUNING : PUTIH);
      if (i === 1) petak.forEach((p, n) => p.material.color.set(dipilih && n < (tenang ? 12 : (hidup * 3) % 15) ? KUNING : '#d7def2'));
    }),
    (t, hidup) => {
      papanBerkas.scale.setScalar(pantul(0, 0.7, t));
      centang.forEach((c, i) => c.scale.setScalar(pantul(0.9 + i * 0.55, 1.25 + i * 0.55, t)));
      const turun = halus(2.5, 2.95, t) - halus(3.15, 3.7, t);
      cap.position.set(0.18 + (1 - turun) * 0.5, 0.4 + (1 - turun) * 0.25, 0.1 + (1 - turun) * 1.1);
      cap.visible = t > 2.3 && t < 3.7;
      bekasCap.visible = t > 2.95;
      sales4.g.scale.setScalar(pantul(0.2, 0.85, t) * 1.12);
      sales4.kepala.rotation.y = 0.35;
      sales4.kepala.rotation.x = Math.sin(hidup * 2.2) * 0.05;
      sales4.tangan[1].rotation.set(0, 0, 1.5 + Math.sin(hidup * 2.2) * 0.06);
    },
    (t, hidup) => {
      const TIBA = 3.4, x = -5.2 + 5 * (1 - (1 - MathUtils.clamp(t / TIBA, 0, 1)) ** 2);
      jalan.position.set(x, 0.02 + (t < TIBA ? Math.abs(Math.sin(t * 17)) * 0.012 : 0), 0.95);
      motor5.roda.forEach((r) => { r.rotation.z = -x / 0.3; });
      const senang = halus(TIBA - 0.6, TIBA, t);
      pembeli.g.position.y = tenang ? 0 : Math.abs(Math.sin(hidup * 5)) * 0.13 * senang * (1 - halus(TIBA + 2.5, TIBA + 3.5, t));
      melambai(pembeli, hidup, 0.55 + senang * 0.45);
      konfeti.visible = t > TIBA;
      if (konfeti.visible) for (let i = 0; i < 70; i++) {
        const u = tenang ? (i * 0.377) % 1 : ((i * 0.377) % 1 + (t - TIBA) * 0.2) % 1;
        P.set(((i * 0.618) % 1) * 4.6 - 1.9 + Math.sin(u * 9 + i) * 0.12, 3.1 - u * 3.05, ((i * 0.719) % 1) * 2 - 0.1);
        konfeti.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(sumbu, i + u * 14), S.setScalar(tenang ? 1 : halus(TIBA, TIBA + 0.4, t))));
      }
      konfeti.instanceMatrix.needsUpdate = true;
    },
  ];

  const lihat = KAMERA[0][1].clone();
  function gambar(dt, langsung = false) {
    waktu += dt;
    const t = tenang ? 99 : waktu;
    ADEGAN.forEach((a, i) => { a.visible = i === kini; });
    GERAK[kini](t, tenang ? 0 : waktu, dt);
    const [pos, titik] = KAMERA[kini], k = langsung || tenang ? 1 : 1 - Math.exp(-dt * 5);
    P.copy(pos);
    if (!tenang) { P.x += arah.x * 0.35; P.y -= arah.y * 0.2; }
    kamera.position.lerp(P, k);
    kamera.lookAt(lihat.lerp(titik, k));
    renderer.render(scene, kamera);
  }

  const ukur = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    // Layar sempit: sudut pandang dilebarkan supaya sisi kiri-kanan adegan tidak terpotong.
    kamera.fov = Math.max(32, MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(20)) / kamera.aspect)));
    kamera.updateProjectionMatrix();
    gambar(0, true);
  };
  new ResizeObserver(ukur).observe(canvas);

  // Hanya menggambar saat terlihat di layar, supaya baterai HP hemat.
  let akhir = 0;
  const putaran = (kini_) => { const dt = Math.min(0.05, (kini_ - akhir) / 1000); akhir = kini_; gambar(dt); };
  new IntersectionObserver(([e]) => {
    akhir = performance.now();
    renderer.setAnimationLoop(e.isIntersecting && !tenang ? putaran : null);
  }).observe(canvas);

  const sinar = new Raycaster(), titikLayar = new Vector2();
  const bayarDi = (e) => {
    if (kini !== 2) return undefined;
    const k = canvas.getBoundingClientRect();
    sinar.setFromCamera(titikLayar.set(((e.clientX - k.left) / k.width) * 2 - 1, 1 - ((e.clientY - k.top) / k.height) * 2), kamera);
    let o = sinar.intersectObject(caraBayar)[0]?.object;
    while (o && o.userData.bayar === undefined) o = o.parent;
    return o?.userData.bayar;
  };
  canvas.addEventListener('click', (e) => { const i = bayarDi(e); if (i !== undefined) onBayar(i); });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const k = canvas.getBoundingClientRect();
    arah.x = ((e.clientX - k.left) / k.width) * 2 - 1;
    arah.y = ((e.clientY - k.top) / k.height) * 2 - 1;
    canvas.style.cursor = bayarDi(e) === undefined ? '' : 'pointer';
  });

  return {
    langkah(i) { kini = i; waktu = 0; chatTampil = -1; gambar(0, true); },
    warna(w) { cat.color.set(w); gambar(0); },
    bayar(i) { bayar = i; gambar(0); },
  };
}
