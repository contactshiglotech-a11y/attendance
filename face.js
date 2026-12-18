/* Shiglo Attendance — face recognition (face-api.js, runs fully in the browser) */
'use strict';
const FACE_CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15';
const FACE = {
  ready: false, loading: null, opts: null,
  async load(onStatus) {
    if (this.ready) return;
    if (this.loading) return this.loading;
    this.loading = (async () => {
      onStatus && onStatus('Face model load ho raha hai…');
      if (!window.faceapi) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = FACE_CDN + '/dist/face-api.js'; s.onload = res; s.onerror = () => rej(new Error('face-api load nahi hua (internet check karein)')); document.head.appendChild(s); });
      const nets = async base => {
        await faceapi.nets.tinyFaceDetector.loadFromUri(base);
        await faceapi.nets.faceLandmark68Net.loadFromUri(base);
        await faceapi.nets.faceRecognitionNet.loadFromUri(base);
      };
      try { if (location.protocol === 'file:') throw 0; await nets('./model'); }
      catch { await nets(FACE_CDN + '/model'); }
      this.opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.4 });
      this.ready = true;
    })();
    try { await this.loading; } finally { this.loading = null; }
  },
  // Step 1 (fast): find all faces, keep the biggest one (the person standing in front)
  async detect(input) {
    const res = await faceapi.detectAllFaces(input, this.opts).withFaceLandmarks();
    if (!res.length) return null;
    const area = r => r.detection.box.width * r.detection.box.height;
    res.sort((a, b) => area(b) - area(a));
    return { raw: res[0], box: res[0].detection.box, ear: this.ear(res[0].landmarks), count: res.length };
  },
  // Step 2 (slower): face fingerprint, only when the face is close and centred
  async describe(input, d) {
    const rect = d.raw.landmarks.align(null, { useDlibAlignment: true });
    const [crop] = await faceapi.extractFaces(input, [rect]);
    return Array.from(await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(crop));
  },
  async best(input) {
    const d = await this.detect(input); if (!d) return null;
    return { ...d, desc: await this.describe(input, d) };
  },
  // Eye aspect ratio from 68 landmarks: open eye ~0.25-0.35, closed eye much lower
  ear(lm) {
    const p = lm.positions, d = (i, j) => Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y);
    const e = a => (d(a + 1, a + 5) + d(a + 2, a + 4)) / (2 * d(a, a + 3));
    return (e(36) + e(42)) / 2;
  },
  // Fast check (no recognition): biggest face + eye openness, used while waiting for a blink
  async quick(input) {
    const res = await faceapi.detectAllFaces(input, this.opts).withFaceLandmarks();
    if (!res.length) return null;
    const area = r => r.detection.box.width * r.detection.box.height;
    res.sort((a, b) => area(b) - area(a));
    return { box: res[0].detection.box, ear: this.ear(res[0].landmarks) };
  },
  dist(a, b) { if (!a || !b || a.length !== b.length) return 9; let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); },
  // Find which employee this descriptor belongs to
  match(desc) {
    const scores = [];
    for (const e of activeEmps()) {
      if (!e.faces || !e.faces.length) continue;
      let m = 9; for (const f of e.faces) m = Math.min(m, this.dist(desc, f));
      scores.push({ emp: e, d: m });
    }
    scores.sort((a, b) => a.d - b.d);
    const thr = +S.settings.matchThreshold || 0.5;
    const [b1, b2] = scores;
    if (!b1 || b1.d > thr) return { emp: null, d: b1?.d };
    if (b2 && b2.d - b1.d < 0.04) return { emp: null, d: b1.d, unsure: true };
    return { emp: b1.emp, d: b1.d };
  },
  round(desc) { return desc.map(v => Math.round(v * 10000) / 10000); },
  thumb(src, box, size = 160) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
    let sx = 0, sy = 0, sw = w, sh = h;
    if (box) { const m = box.width * 0.35; sx = Math.max(0, box.x - m); sy = Math.max(0, box.y - m); sw = Math.min(w - sx, box.width + 2 * m); sh = Math.min(h - sy, box.height + 2 * m); const s = Math.min(sw, sh); sw = sh = s; }
    else { const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; }
    x.drawImage(src, sx, sy, sw, sh, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.7);
  },
  snap(video, width = 320) {
    const c = document.createElement('canvas'); c.width = width; c.height = Math.round(width * video.videoHeight / video.videoWidth) || 240;
    c.getContext('2d').drawImage(video, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6);
  },
};

async function startCamera(video, facing = 'user') {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Is browser me camera nahi chal raha. Chrome use karein aur app https link se kholein.');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  await video.play();
  return stream;
}
function stopCamera(stream) { stream?.getTracks().forEach(t => t.stop()); }

function drawBox(canvas, video, box, color, label) {
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  const x = canvas.getContext('2d'); x.clearRect(0, 0, canvas.width, canvas.height);
  if (!box) return;
  x.lineWidth = 3; x.strokeStyle = color; x.strokeRect(box.x, box.y, box.width, box.height);
  if (label) { // canvas is mirrored by CSS, so draw text mirrored back
    x.save(); x.scale(-1, 1); x.font = 'bold 22px Inter,sans-serif'; x.fillStyle = color;
    x.fillText(label, -(box.x + box.width), Math.max(22, box.y - 8)); x.restore();
  }
}
