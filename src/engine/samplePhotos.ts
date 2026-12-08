/**
 * Deterministic procedural studio sample photos for offline/sandbox reliability
 * and instant zero-latency testing of adjustments, filters, crop, and background removal.
 */

export function generateSunsetLandscapeDataUrl(width = 1600, height = 1000): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;

  // Rich twilight-to-amber sky
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0d1333');
  sky.addColorStop(0.32, '#2d1b54');
  sky.addColorStop(0.62, '#a73c6a');
  sky.addColorStop(0.84, '#f28249');
  sky.addColorStop(1, '#ffd07d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Subtle stars in upper twilight sky
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 397) % width);
    const sy = ((i * 131) % Math.round(height * 0.36));
    const r = (i % 3 === 0 ? 1.8 : 1.1);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant sunset disc + atmospheric halo
  const sunX = width * 0.54;
  const sunY = height * 0.66;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, width * 0.02, sunX, sunY, width * 0.24);
  sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.96)');
  sunGlow.addColorStop(0.32, 'rgba(255, 195, 102, 0.65)');
  sunGlow.addColorStop(0.68, 'rgba(232, 93, 117, 0.22)');
  sunGlow.addColorStop(1, 'rgba(232, 93, 117, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, width * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Distant violet ridge
  ctx.fillStyle = '#331c4f';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.66);
  ctx.lineTo(width * 0.16, height * 0.54);
  ctx.lineTo(width * 0.34, height * 0.68);
  ctx.lineTo(width * 0.53, height * 0.49);
  ctx.lineTo(width * 0.74, height * 0.67);
  ctx.lineTo(width * 0.9, height * 0.56);
  ctx.lineTo(width, height * 0.63);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Midground indigo peaks
  ctx.fillStyle = '#1b1136';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.74);
  ctx.lineTo(width * 0.22, height * 0.61);
  ctx.lineTo(width * 0.45, height * 0.76);
  ctx.lineTo(width * 0.68, height * 0.58);
  ctx.lineTo(width * 0.88, height * 0.74);
  ctx.lineTo(width, height * 0.69);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Reflective alpine lake band
  const lakeTop = height * 0.77;
  const lake = ctx.createLinearGradient(0, lakeTop, 0, height);
  lake.addColorStop(0, '#2a1a4e');
  lake.addColorStop(0.45, '#682c5c');
  lake.addColorStop(1, '#100c24');
  ctx.fillStyle = lake;
  ctx.fillRect(0, lakeTop, width, height - lakeTop);

  // Shimmering sun reflection across water
  ctx.fillStyle = 'rgba(255, 210, 130, 0.36)';
  for (let row = 0; row < 18; row++) {
    const ry = lakeTop + row * ((height - lakeTop) / 18);
    const rw = Math.max(24, width * 0.16 * (1 - row / 22));
    ctx.fillRect(sunX - rw / 2 + Math.sin(row * 1.4) * 14, ry, rw, 3);
  }

  // Foreground dark shore silhouette
  ctx.fillStyle = '#090716';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.84);
  ctx.quadraticCurveTo(width * 0.2, height * 0.9, width * 0.36, height);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width, height);
  ctx.lineTo(width, height * 0.83);
  ctx.quadraticCurveTo(width * 0.82, height * 0.91, width * 0.66, height);
  ctx.closePath();
  ctx.fill();

  return c.toDataURL('image/jpeg', 0.95);
}

/**
 * Generates a crisp studio object on a clean solid backdrop — great for testing
 * the local Background Remover, Retouch, and Export PNG transparency.
 */
export function generateStudioSubjectDataUrl(width = 1200, height = 1200): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;

  // Clean uniform studio teal backdrop
  ctx.fillStyle = '#1b3b5c';
  ctx.fillRect(0, 0, width, height);

  // Studio camera lens / geometric prism sculpture subject in center
  const cx = width / 2;
  const cy = height / 2;

  // Outer metallic camera body
  ctx.fillStyle = '#1e2433';
  ctx.beginPath();
  ctx.roundRect(cx - 290, cy - 200, 580, 390, 48);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#94a3b8';
  ctx.stroke();

  // Top viewfinder housing
  ctx.fillStyle = '#272f42';
  ctx.beginPath();
  ctx.roundRect(cx - 125, cy - 265, 250, 82, 24);
  ctx.fill();
  ctx.stroke();

  // Shutter button accent
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.roundRect(cx + 150, cy - 232, 76, 32, 12);
  ctx.fill();

  // Outer lens ring
  const lensGrad = ctx.createLinearGradient(cx - 150, cy - 150, cx + 150, cy + 150);
  lensGrad.addColorStop(0, '#64748b');
  lensGrad.addColorStop(0.5, '#0f172a');
  lensGrad.addColorStop(1, '#475569');
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 10, 155, 0, Math.PI * 2);
  ctx.fill();

  // Glass element with multi-coated purple/cyan reflection
  const glass = ctx.createRadialGradient(cx - 35, cy - 25, 16, cx, cy + 10, 118);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.45, '#6d28d9');
  glass.addColorStop(0.8, '#0f172a');
  glass.addColorStop(1, '#020617');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(cx, cy + 10, 116, 0, Math.PI * 2);
  ctx.fill();

  // Crisp specular glint
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.ellipse(cx - 42, cy - 32, 24, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();

  return c.toDataURL('image/png');
}

/**
 * Render the homepage Before/After comparison canvas pair directly onto two canvas elements.
 */
export function paintComparisonShowcase(canvas: HTMLCanvasElement, edited: boolean): void {
  const w = 1200;
  const h = 675;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (edited) {
    sky.addColorStop(0, '#10153a');
    sky.addColorStop(0.38, '#55257a');
    sky.addColorStop(0.7, '#d9536f');
    sky.addColorStop(1, '#ffb563');
  } else {
    sky.addColorStop(0, '#4d5263');
    sky.addColorStop(0.45, '#6c7080');
    sky.addColorStop(0.8, '#888a96');
    sky.addColorStop(1, '#9b9aa3');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun
  const sx = w * 0.66;
  const sy = h * 0.38;
  const sun = ctx.createRadialGradient(sx, sy, 12, sx, sy, 165);
  if (edited) {
    sun.addColorStop(0, '#fff7cc');
    sun.addColorStop(0.35, 'rgba(255, 190, 92, 0.72)');
    sun.addColorStop(1, 'rgba(255, 110, 80, 0)');
  } else {
    sun.addColorStop(0, '#dcdce2');
    sun.addColorStop(0.4, 'rgba(200, 200, 210, 0.35)');
    sun.addColorStop(1, 'rgba(150, 150, 160, 0)');
  }
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 165, 0, Math.PI * 2);
  ctx.fill();

  // Mountain Range 1
  ctx.fillStyle = edited ? '#2a184b' : '#585b68';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.66);
  ctx.lineTo(w * 0.22, h * 0.42);
  ctx.lineTo(w * 0.45, h * 0.68);
  ctx.lineTo(w * 0.69, h * 0.48);
  ctx.lineTo(w * 0.9, h * 0.64);
  ctx.lineTo(w, h * 0.56);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Mountain Range 2
  ctx.fillStyle = edited ? '#130c2e' : '#40434e';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.78);
  ctx.lineTo(w * 0.16, h * 0.64);
  ctx.lineTo(w * 0.39, h * 0.8);
  ctx.lineTo(w * 0.58, h * 0.58);
  ctx.lineTo(w * 0.84, h * 0.79);
  ctx.lineTo(w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Reflective water strip
  const waterY = h * 0.79;
  const water = ctx.createLinearGradient(0, waterY, 0, h);
  if (edited) {
    water.addColorStop(0, '#442061');
    water.addColorStop(0.5, '#993e6d');
    water.addColorStop(1, '#120e29');
  } else {
    water.addColorStop(0, '#5a5d68');
    water.addColorStop(1, '#393b44');
  }
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, w, h - waterY);

  if (edited) {
    // Water highlights + cinematic glow
    ctx.fillStyle = 'rgba(255, 206, 128, 0.45)';
    for (let i = 0; i < 12; i++) {
      const rw = 160 - i * 10;
      ctx.fillRect(sx - rw / 2 + Math.sin(i) * 10, waterY + i * 11 + 6, rw, 3);
    }
    // Subtle cyan rim vignette
    const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8,11,24,0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
