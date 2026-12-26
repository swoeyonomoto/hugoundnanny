// A few tiny specks, barely there, then gone. Skipped when the device asks for reduced motion.
export function glitter() {
  if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.getElementById('fg-glitter')?.remove();
  const cv = document.createElement('canvas'); cv.id = 'fg-glitter'; cv.setAttribute('aria-hidden', 'true');
  const x = cv.getContext('2d'); if (!x) return;
  document.body.appendChild(cv);
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2), LEN = 3800;
  cv.width = W * d; cv.height = H * d; x.scale(d, d);
  const tones = ['#D9C08C', '#C8A96A', '#EBDDBD', '#B99A5B', '#F3E9D2'];
  const bits = Array.from({ length: W > 860 ? 26 : 14 }, (_, i) => ({
    x: Math.random() * W, y: Math.random() * H * 0.6 - 20, r: 0.7 + Math.random() * 0.9, v: 0.02 + Math.random() * 0.03,
    a: Math.random() * 6.3, s: 0.003 + Math.random() * 0.006, w: 8 + Math.random() * 22, c: tones[i % tones.length],
  }));
  const t0 = performance.now();
  (function frame(now: number) {
    const e = Math.max(0, now - t0); if (e > LEN || !cv.isConnected) { cv.remove(); return; }
    x.clearRect(0, 0, W, H);
    const fade = Math.min(1, e / 700, (LEN - e) / 1500) * 0.7;
    bits.forEach(b => {
      const px = b.x + Math.sin(b.a + e * 0.0012) * b.w, py = b.y + b.v * e * (H / 700), tw = Math.abs(Math.cos(b.a + e * b.s));
      if (py < -10 || py > H + 10) return;
      x.globalAlpha = fade * (0.3 + 0.7 * tw); x.fillStyle = b.c;
      x.beginPath(); x.ellipse(px, py, b.r, Math.max(0.4, b.r * tw), b.a, 0, 6.3); x.fill();
    });
    requestAnimationFrame(frame);
  })(t0);
  setTimeout(() => cv.remove(), LEN + 500);
}
