import { useEffect, useRef } from 'react';
import type { LabValues, VirtualLabId } from '../../lib/virtualLabs';

const W = 960;
const H = 560;
const value = (values: LabValues, key: string) => Number(values[key] ?? 0);
const choice = (values: LabValues, key: string) => String(values[key] ?? '');
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function SimulationCanvas({ id, values, title }: { id: VirtualLabId; values: LabValues; title: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawSimulation(context, W, H, id, values);
  }, [id, values]);

  return <figure className="m-0 overflow-hidden rounded-xl border border-line bg-[#0a0c0e]">
    <canvas ref={canvasRef} className="block h-auto w-full" style={{ aspectRatio: `${W}/${H}` }} aria-label={`${title} live simulation rendered from controls`} role="img" />
    <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-[8px] text-muted sm:px-4"><span>Procedural vector render · berubah langsung dari kontrol</span><span>Model pembelajaran, bukan kalibrasi perangkat</span></figcaption>
  </figure>;
}

function drawSimulation(ctx: CanvasRenderingContext2D, w: number, h: number, id: VirtualLabId, values: LabValues) {
  ctx.clearRect(0, 0, w, h);
  switch (id) {
    case 'exposure-triangle': drawExposure(ctx, w, h, values); break;
    case 'depth-of-field': drawDepthOfField(ctx, w, h, values); break;
    case 'shutter-motion': drawMotion(ctx, w, h, values); break;
    case 'white-balance': drawWhiteBalance(ctx, w, h, values); break;
    case 'camera-lens': drawLens(ctx, w, h, values); break;
    case 'lighting-setup': drawLighting(ctx, w, h, values); break;
    case 'product-studio': drawProductStudio(ctx, w, h, values); break;
    case 'shot-angle': drawShotAngle(ctx, w, h, values); break;
    case 'video-production': drawVideoProduction(ctx, w, h, values); break;
    case 'live-streaming': drawLiveStreaming(ctx, w, h, values); break;
  }
}

function drawExposure(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const aperture = value(values, 'aperture');
  const iso = value(values, 'iso');
  const seconds = 2 ** value(values, 'shutterStops') / 125;
  const ev = Math.log2((aperture * aperture) / seconds) - Math.log2(iso / 100);
  const brightness = clamp(2 ** (13 - ev), 0.06, 4);
  drawPhotoScene(ctx, w, h, { sky: '#1b3856', ground: '#54714f', subject: '#302b32' });
  applyBrightness(ctx, w, h, brightness);
  drawViewfinder(ctx, w, h);
  drawTag(ctx, 24, 28, 'LIVE EXPOSURE PREVIEW', '#ff966f');
  drawText(ctx, `${ev.toFixed(1)} EV`, w - 28, 42, '#ffffff', 18, 'right', '700');
  drawExposureTriangle(ctx, 760, 390, aperture, seconds, iso);
  drawHistogram(ctx, 38, h - 92, 280, 52, brightness);
}

function drawDepthOfField(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const aperture = value(values, 'aperture');
  const focal = value(values, 'focalLength');
  const distance = value(values, 'distance');
  const blur = clamp(((focal / 50) ** 2) * (1.8 / aperture) * (2.4 / distance) * 5.2, 0, 22);
  ctx.fillStyle = '#111721'; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.filter = blur > 0.2 ? `blur(${Math.round(blur)}px)` : 'none';
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72); sky.addColorStop(0, '#243f59'); sky.addColorStop(1, '#526d71'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.72);
  ctx.fillStyle = '#52715a'; ctx.fillRect(0, h * 0.55, w, h * 0.45);
  for (let i = 0; i < 34; i++) {
    const x = (i * 97 + 45) % w;
    const y = 100 + (i * 53) % 270;
    const r = 8 + ((i * 17) % 25) + blur * 0.15;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,203,131,.75)' : i % 2 ? 'rgba(142,220,177,.45)' : 'rgba(246,150,116,.4)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = `rgba(231,245,232,${0.18 + i * 0.018})`; ctx.lineWidth = 2 + blur * 0.04;
    ctx.beginPath(); ctx.moveTo(70 + i * 82, h * 0.58); ctx.lineTo(150 + i * 72, h); ctx.stroke();
  }
  ctx.restore();
  drawPerson(ctx, w * 0.51, h * 0.78, 1.15, '#27333a', '#d6a27f');
  drawFocusBrackets(ctx, w * 0.51, h * 0.47, 60);
  drawTag(ctx, 24, 28, 'SUBJECT SHARP · BACKGROUND BLUR PROXY', '#b8d1ff');
  drawText(ctx, `${Math.round(focal)} mm · f/${aperture.toFixed(1)}`, w - 26, 40, '#ffffff', 17, 'right', '700');
  drawScaleBar(ctx, 34, h - 42, 220, clamp(blur / 22, 0, 1), 'BACKGROUND BLUR');
  drawTag(ctx, w - 245, h - 54, `SUBJECT ${distance.toFixed(1)} m`, '#e6eaf1');
}

function drawMotion(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const seconds = 2 ** value(values, 'shutterStops') / 125;
  const speed = value(values, 'subjectSpeed');
  const pan = value(values, 'pan');
  const trail = clamp(speed * seconds * 32 * (1 - pan / 100), 0, 260);
  drawPhotoScene(ctx, w, h, { sky: '#233245', ground: '#656354', subject: '#d87554', subjectX: 0.51 });
  const baseX = w * 0.52;
  const y = h * 0.66;
  const ghosts = Math.min(10, Math.max(1, Math.ceil(trail / 13)));
  for (let i = ghosts; i > 0; i--) {
    const offset = trail * (i / ghosts);
    ctx.save(); ctx.globalAlpha = 0.055 + (1 - i / ghosts) * 0.09;
    drawRunner(ctx, baseX - offset, y, 0.82, '#ffb19a'); ctx.restore();
  }
  drawRunner(ctx, baseX, y, 0.82, '#f18967');
  ctx.save(); ctx.strokeStyle = 'rgba(255,173,140,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(baseX - trail - 60, y - 48); ctx.lineTo(baseX + 20, y - 48); ctx.stroke(); ctx.restore();
  drawTag(ctx, 24, 28, 'MOTION CAPTURE MODEL', '#ffc08e');
  drawText(ctx, `TRAIL ${Math.round(trail)} px`, w - 26, 40, '#ffffff', 17, 'right', '700');
  drawText(ctx, `SHUTTER ${formatShutterLocal(value(values, 'shutterStops'))}`, 32, h - 30, '#e5e8ec', 11, 'left', '600');
  drawText(ctx, `PAN ${Math.round(pan)}%`, w - 32, h - 30, '#e5e8ec', 11, 'right', '600');
}

function drawWhiteBalance(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const sourceMap: Record<string, number> = { tungsten: 3200, daylight: 5600, shade: 7500 };
  const sourceTemp = sourceMap[choice(values, 'sceneLight')] ?? 5600;
  const cameraTemp = value(values, 'temperature');
  const tint = value(values, 'tint');
  const warmth = clamp(Math.log2(cameraTemp / sourceTemp) / 1.45, -1, 1);
  ctx.fillStyle = '#11151a'; ctx.fillRect(0, 0, w, h);
  const room = ctx.createLinearGradient(0, 0, w, h); room.addColorStop(0, '#45525b'); room.addColorStop(1, '#1f2d34'); ctx.fillStyle = room; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c9b795'; ctx.fillRect(0, 0, w, 28); ctx.fillStyle = '#9c8061'; ctx.fillRect(0, 28, w, 8);
  ctx.fillStyle = '#303943'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  // Synthetic skin tone portrait and neutral chart: every colored pixel is drawn from primitives.
  ctx.fillStyle = '#30353a'; ctx.fillRect(w * 0.08, h * 0.27, w * 0.23, h * 0.5);
  drawPerson(ctx, w * 0.2, h * 0.81, 1.23, '#384654', '#cb9576');
  ctx.fillStyle = '#d6c7a5'; ctx.fillRect(w * 0.56, h * 0.28, w * 0.32, h * 0.35);
  const swatches = ['#f1eee4', '#b4b4aa', '#777a7b', '#373b40', '#cb6b4d', '#5d866f'];
  const gap = 6, sw = (w * 0.32 - gap * 5) / 6;
  swatches.forEach((color, index) => { ctx.fillStyle = color; ctx.fillRect(w * 0.56 + index * (sw + gap), h * 0.28, sw, h * 0.35); });
  ctx.fillStyle = 'rgba(12,18,24,.38)'; ctx.fillRect(w * 0.54, h * 0.69, w * 0.37, 26);
  drawText(ctx, 'NEUTRAL + SKIN REFERENCES', w * 0.725, h * 0.72, '#eef0eb', 10, 'center', '700');
  const warmAlpha = Math.abs(warmth) * 0.43;
  if (warmth > 0) { ctx.fillStyle = `rgba(255,127,38,${warmAlpha})`; ctx.fillRect(0, 0, w, h); }
  else { ctx.fillStyle = `rgba(53,132,255,${warmAlpha})`; ctx.fillRect(0, 0, w, h); }
  if (tint > 0) { ctx.fillStyle = `rgba(224,65,150,${Math.abs(tint) / 240})`; ctx.fillRect(0, 0, w, h); }
  else { ctx.fillStyle = `rgba(55,190,126,${Math.abs(tint) / 240})`; ctx.fillRect(0, 0, w, h); }
  drawTag(ctx, 24, 28, 'WHITE BALANCE / COLOR CAST', '#d9deff');
  drawText(ctx, `${Math.round(cameraTemp)} K`, w - 28, 40, '#ffffff', 18, 'right', '700');
  drawText(ctx, `SOURCE ${sourceTemp} K · TINT ${tint > 0 ? '+' : ''}${Math.round(tint)}`, 32, h - 28, '#f3f3f1', 11, 'left', '600');
  drawTemperatureScale(ctx, w * 0.58, h - 60, w * 0.31, cameraTemp);
}

function drawLens(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const focal = value(values, 'focalLength');
  const crop = value(values, 'cropFactor');
  const distance = value(values, 'cameraDistance');
  const matched = choice(values, 'framing') === 'matched';
  const effectiveDistance = matched ? distance * (focal / 50) : distance;
  const zoom = matched ? 1 : focal * crop / 50;
  const baseRatio = distance / (distance + 8);
  const matchedRatio = effectiveDistance / (effectiveDistance + 8);
  const backgroundScale = matched ? clamp(matchedRatio / baseRatio, 0.85, 2.8) : zoom;
  ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(58, 54, 844, 432); ctx.clip();
  ctx.translate(w / 2, h * 0.51); ctx.scale(backgroundScale, backgroundScale); ctx.translate(-w / 2, -h * 0.51);
  drawLensBackground(ctx, w, h);
  ctx.restore();
  if (matched) {
    drawPerson(ctx, w * 0.53, h * 0.86, 1.05, '#e2a080', '#d3a17f');
  } else {
    ctx.save(); ctx.translate(w / 2, h * 0.53); ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h * 0.53);
    drawPerson(ctx, w * 0.53, h * 0.86, 1.05, '#e2a080', '#d3a17f'); ctx.restore();
  }
  drawFrame(ctx, 58, 54, 844, 432, '#edf0ec');
  drawThirds(ctx, 58, 54, 844, 432, 'rgba(255,255,255,.3)');
  drawTag(ctx, 24, 28, matched ? 'MATCHED SUBJECT FRAMING' : 'CAMERA POSITION LOCKED', '#c2ddff');
  const fov = 2 * Math.atan(36 / (2 * focal * crop)) * 180 / Math.PI;
  drawFovWedge(ctx, w - 155, h - 105, fov);
  drawText(ctx, `${Math.round(focal)} mm · ${crop.toFixed(1)}×`, w - 28, 40, '#ffffff', 17, 'right', '700');
  drawText(ctx, `HORIZONTAL FOV ${fov.toFixed(1)}°`, 28, h - 24, '#edf0f4', 10, 'left', '700');
}

function drawLensBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 40, 0, h * 0.7); sky.addColorStop(0, '#507083'); sky.addColorStop(1, '#d1b58d'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.72);
  ctx.fillStyle = '#65776c'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(150, 190); ctx.lineTo(300, 290); ctx.lineTo(440, 160); ctx.lineTo(650, 295); ctx.lineTo(810, 210); ctx.lineTo(960, 280); ctx.lineTo(960, 430); ctx.lineTo(0, 430); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#857d60'; ctx.fillRect(0, 380, w, h - 380);
  ctx.fillStyle = '#d1c8af'; ctx.fillRect(680, 215, 120, 180); ctx.fillStyle = '#5e6b70'; ctx.fillRect(700, 236, 36, 45); ctx.fillRect(750, 236, 36, 45); ctx.fillRect(700, 300, 86, 95);
  // foreground tree at left; background and foreground scale differently when perspective changes.
  ctx.fillStyle = '#253f39'; ctx.fillRect(76, 235, 24, 220); ctx.fillStyle = '#35564a';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(85 + (i % 2) * 35, 210 + Math.floor(i / 2) * 52, 55, 0, Math.PI * 2); ctx.fill(); }
}

function drawLighting(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const angle = value(values, 'keyAngle');
  const source = value(values, 'sourceSize');
  const fill = value(values, 'fill');
  const rim = value(values, 'rim');
  ctx.fillStyle = '#111820'; ctx.fillRect(0, 0, w, h);
  const backdrop = ctx.createRadialGradient(w * 0.52, h * 0.45, 30, w * 0.52, h * 0.48, 420); backdrop.addColorStop(0, '#48515c'); backdrop.addColorStop(1, '#161b21'); ctx.fillStyle = backdrop; ctx.fillRect(0, 0, w, h);
  const keyOnRight = angle >= 0;
  const lightX = keyOnRight ? w * 0.83 : w * 0.17;
  const panelY = h * 0.35;
  ctx.save(); ctx.shadowBlur = 18 + source * 28; ctx.shadowColor = '#ffd7a2'; ctx.fillStyle = '#f8d59e';
  roundedRect(ctx, lightX - 38 - source * 18, panelY - 62, 76 + source * 36, 124, 10); ctx.fill(); ctx.restore();
  drawText(ctx, 'KEY', lightX, panelY + 82, '#ffe0b6', 10, 'center', '700');
  const faceX = w * 0.49, faceY = h * 0.46;
  const shadowBlur = 1 + source * 25;
  ctx.save(); ctx.shadowColor = 'rgba(4,7,12,.9)'; ctx.shadowBlur = shadowBlur; ctx.fillStyle = '#242a31';
  ctx.beginPath(); ctx.ellipse(faceX, faceY + 118, 145, 202, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const faceGrad = ctx.createLinearGradient(faceX - 150, faceY, faceX + 150, faceY);
  if (keyOnRight) { faceGrad.addColorStop(0, `rgb(${56 + fill * 0.6},${43 + fill * 0.45},${43 + fill * 0.4})`); faceGrad.addColorStop(0.48, '#b87960'); faceGrad.addColorStop(1, '#f1c19b'); }
  else { faceGrad.addColorStop(0, '#f1c19b'); faceGrad.addColorStop(0.52, '#b87960'); faceGrad.addColorStop(1, `rgb(${56 + fill * 0.6},${43 + fill * 0.45},${43 + fill * 0.4})`); }
  ctx.fillStyle = faceGrad; ctx.beginPath(); ctx.ellipse(faceX, faceY, 115, 152, 0, 0, Math.PI * 2); ctx.fill();
  // neck, shoulders, nose, eyes, and simple rim highlight.
  ctx.fillStyle = '#ae725b'; roundedRect(ctx, faceX - 38, faceY + 116, 76, 74, 18); ctx.fill();
  ctx.fillStyle = '#202a36'; ctx.beginPath(); ctx.moveTo(faceX - 130, faceY + 184); ctx.quadraticCurveTo(faceX, faceY + 120, faceX + 132, faceY + 184); ctx.lineTo(faceX + 185, h); ctx.lineTo(faceX - 185, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#31231f'; ctx.beginPath(); ctx.arc(faceX - 42, faceY - 16, 8, 0, Math.PI * 2); ctx.arc(faceX + 40, faceY - 16, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,224,187,${rim / 180})`; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(faceX, faceY, 116, 153, 0, keyOnRight ? -1.4 : 1.5, keyOnRight ? 1.2 : 4.5); ctx.stroke();
  const fillX = keyOnRight ? w * 0.15 : w * 0.85;
  ctx.fillStyle = `rgba(131,190,227,${0.15 + fill / 450})`; ctx.beginPath(); ctx.ellipse(fillX, h * 0.47, 42, 76, 0, 0, Math.PI * 2); ctx.fill();
  drawText(ctx, 'FILL', fillX, h * 0.47 + 96, '#bde0f2', 10, 'center', '700');
  drawTag(ctx, 24, 28, 'KEY · FILL · RIM', '#ffd6a5');
  drawText(ctx, `KEY ${Math.round(angle)}°`, w - 26, 38, '#ffffff', 16, 'right', '700');
  drawScaleBar(ctx, 28, h - 38, 180, source, 'SOURCE SIZE');
  drawScaleBar(ctx, w - 215, h - 38, 180, fill / 100, 'FILL LEVEL');
}

function drawProductStudio(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const product = choice(values, 'product');
  const angle = value(values, 'keyAngle') * Math.PI / 180;
  const source = value(values, 'sourceSize');
  const fill = value(values, 'fill');
  const gloss = value(values, 'gloss');
  const rotation = value(values, 'rotation') * Math.PI / 180;
  ctx.fillStyle = '#e8e2d7'; ctx.fillRect(0, 0, w, h);
  const wall = ctx.createLinearGradient(0, 0, 0, h * 0.75); wall.addColorStop(0, '#e6ded1'); wall.addColorStop(1, '#bfc1bc'); ctx.fillStyle = wall; ctx.fillRect(0, 0, w, h * 0.78);
  const floor = ctx.createLinearGradient(0, h * 0.7, 0, h); floor.addColorStop(0, '#aab0ad'); floor.addColorStop(1, '#727b7c'); ctx.fillStyle = floor; ctx.fillRect(0, h * 0.73, w, h * 0.27);
  const softX = w * 0.5 + Math.cos(angle) * 285; const softY = h * 0.48 + Math.sin(angle) * 140;
  ctx.save(); ctx.shadowColor = 'rgba(255,246,217,.75)'; ctx.shadowBlur = 22 + source * 28; ctx.fillStyle = '#fff2d4'; roundedRect(ctx, softX - 56 - source * 28, softY - 42, 112 + source * 56, 84, 12); ctx.fill(); ctx.restore();
  drawText(ctx, 'SOFTBOX', softX, softY + 61, '#fff9ed', 10, 'center', '700');
  ctx.save(); ctx.fillStyle = `rgba(15,20,24,${0.25 - fill / 600})`; ctx.shadowColor = '#202529'; ctx.shadowBlur = 30 + source * 24; ctx.beginPath(); ctx.ellipse(w * 0.51, h * 0.81, 170, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(w * 0.51, h * 0.56); ctx.rotate(rotation); drawProductShape(ctx, product, gloss, fill); ctx.restore();
  drawTag(ctx, 24, 28, 'GENERATIVE PRODUCT SET', '#334039');
  drawText(ctx, `${product.toUpperCase()} · GLOSS ${Math.round(gloss)}%`, w - 26, 40, '#273239', 14, 'right', '700');
  drawText(ctx, `KEY ${Math.round(value(values, 'keyAngle'))}° · FILL ${Math.round(fill)}%`, 26, h - 22, '#f3f3ed', 10, 'left', '700');
  drawFrame(ctx, 68, 62, w - 136, h - 124, 'rgba(255,255,255,.4)');
  drawThirds(ctx, 68, 62, w - 136, h - 124, 'rgba(255,255,255,.28)');
}

function drawProductShape(ctx: CanvasRenderingContext2D, product: string, gloss: number, fill: number) {
  const highlightAlpha = 0.08 + gloss / 135;
  if (product === 'bottle') {
    const body = ctx.createLinearGradient(-110, 0, 108, 0); body.addColorStop(0, '#164f5c'); body.addColorStop(0.25, '#4c9ba0'); body.addColorStop(0.48, '#c5e0d5'); body.addColorStop(0.62, '#276e7b'); body.addColorStop(1, '#113842');
    ctx.fillStyle = body; ctx.strokeStyle = '#204c56'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-76, -162); ctx.lineTo(-60, -196); ctx.lineTo(-50, -245); ctx.lineTo(50, -245); ctx.lineTo(60, -196); ctx.lineTo(76, -162); ctx.quadraticCurveTo(97, -144, 100, -100); ctx.lineTo(108, 115); ctx.quadraticCurveTo(105, 160, 62, 166); ctx.lineTo(-62, 166); ctx.quadraticCurveTo(-105, 160, -108, 115); ctx.lineTo(-100, -100); ctx.quadraticCurveTo(-97, -144, -76, -162); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e4c58b'; roundedRect(ctx, -51, -285, 102, 47, 8); ctx.fill();
    ctx.fillStyle = '#f3eee1'; roundedRect(ctx, -68, -24, 136, 91, 10); ctx.fill();
    ctx.fillStyle = '#344149'; ctx.font = '700 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('STUDIO', 0, 12); ctx.font = '12px system-ui'; ctx.fillText('BOTANICAL · 500 ml', 0, 38);
    ctx.fillStyle = `rgba(255,255,255,${highlightAlpha})`; roundedRect(ctx, -72, -150, 24 + gloss * 0.4, 270, 18); ctx.fill();
  } else if (product === 'box') {
    const front = ctx.createLinearGradient(-90, -120, 90, 120); front.addColorStop(0, '#f0a56f'); front.addColorStop(0.45, '#cf6749'); front.addColorStop(1, '#7f3c36');
    ctx.fillStyle = '#9c443a'; ctx.beginPath(); ctx.moveTo(85, -150); ctx.lineTo(143, -188); ctx.lineTo(143, 123); ctx.lineTo(85, 160); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e99b6b'; ctx.beginPath(); ctx.moveTo(-90, -150); ctx.lineTo(-32, -188); ctx.lineTo(143, -188); ctx.lineTo(85, -150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = front; roundedRect(ctx, -90, -150, 175, 310, 8); ctx.fill();
    ctx.fillStyle = '#f4e6ce'; roundedRect(ctx, -59, -72, 113, 118, 6); ctx.fill();
    ctx.fillStyle = '#3c3c3a'; ctx.font = '700 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ROAST', -2, -27); ctx.font = '13px system-ui'; ctx.fillText('COFFEE', -2, 3);
    ctx.fillStyle = `rgba(255,245,224,${highlightAlpha})`; roundedRect(ctx, -80, -134, 20 + gloss * 0.25, 265, 8); ctx.fill();
  } else {
    const ball = ctx.createRadialGradient(-48, -75, 8, 28, 22, 185); ball.addColorStop(0, '#f8eecb'); ball.addColorStop(0.17, '#dcbf78'); ball.addColorStop(0.48, '#a67c43'); ball.addColorStop(0.78, '#5c4739'); ball.addColorStop(1, '#29282a');
    ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(0, 0, 158, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,244,${highlightAlpha + fill / 220})`; ctx.beginPath(); ctx.ellipse(-57, -81, 28 + gloss * 0.35, 72, -0.38, 0, Math.PI * 2); ctx.fill();
  }
}

function drawShotAngle(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const size = choice(values, 'shotSize');
  const angle = value(values, 'cameraAngle');
  const focal = value(values, 'focalLength');
  const distance = value(values, 'distance');
  const sizeBase: Record<string, number> = { wide: 0.68, medium: 1, close: 1.48 };
  const scale = clamp((sizeBase[size] ?? 1) * (focal / 50) * (5 / distance), 0.38, 2.1);
  const horizon = clamp(h * 0.49 - angle * 2.0, h * 0.18, h * 0.82);
  ctx.fillStyle = '#12202d'; ctx.fillRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#7ea5b2'); sky.addColorStop(1, '#d2b899'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon);
  ctx.fillStyle = '#747968'; ctx.fillRect(0, horizon, w, h - horizon);
  // Perspective lines from the shifted horizon show the camera's vertical angle.
  ctx.strokeStyle = 'rgba(248,240,220,.34)'; ctx.lineWidth = 2;
  for (let x = -240; x <= w + 240; x += 120) { ctx.beginPath(); ctx.moveTo(w * 0.5, horizon); ctx.lineTo(x, h); ctx.stroke(); }
  for (let i = 1; i <= 5; i++) { const y = horizon + (h - horizon) * (i / 6) ** 1.6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = '#51625d'; ctx.fillRect(0, horizon - 40, w, 18);
  ctx.save(); drawPerson(ctx, w * 0.52, h * 0.89, scale, '#bc765a', '#d9a586'); ctx.restore();
  drawFrame(ctx, 48, 48, w - 96, h - 96, '#f1f3ee'); drawThirds(ctx, 48, 48, w - 96, h - 96, 'rgba(255,255,255,.26)');
  drawFocusBrackets(ctx, w * 0.52, h * 0.43, 66);
  drawTag(ctx, 24, 28, `${size.toUpperCase()} SHOT · ${angle > 0 ? 'HIGH' : angle < 0 ? 'LOW' : 'EYE-LEVEL'} ANGLE`, '#eff0ea');
  drawText(ctx, `${Math.round(focal)} mm · ${distance.toFixed(1)} m`, w - 26, 40, '#ffffff', 14, 'right', '700');
}

function drawVideoProduction(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const fps = Number(choice(values, 'fps')) || 24;
  const angle = value(values, 'shutterAngle');
  const movement = value(values, 'cameraMove');
  const aperture = value(values, 'aperture');
  const shutter = angle / 360 / fps;
  ctx.fillStyle = '#0a0d12'; ctx.fillRect(0, 0, w, h);
  roundedRect(ctx, 20, 18, w - 40, h - 36, 18); ctx.fillStyle = '#171c23'; ctx.fill();
  const x = 42, y = 52, sw = 630, sh = 355;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, sw, sh); ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + sh); sky.addColorStop(0, '#314c61'); sky.addColorStop(0.57, '#9f8873'); sky.addColorStop(1, '#35393c'); ctx.fillStyle = sky; ctx.fillRect(x, y, sw, sh);
  const bgBlur = clamp((1.8 / aperture) * 8, 0, 10);
  ctx.save(); ctx.filter = `blur(${bgBlur}px)`;
  ctx.fillStyle = '#506552'; ctx.beginPath(); ctx.moveTo(x, y + sh * 0.62); ctx.lineTo(x + sw * 0.28, y + sh * 0.29); ctx.lineTo(x + sw * 0.52, y + sh * 0.65); ctx.lineTo(x + sw * 0.75, y + sh * 0.32); ctx.lineTo(x + sw, y + sh * 0.61); ctx.lineTo(x + sw, y + sh); ctx.lineTo(x, y + sh); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#71674f'; ctx.fillRect(x, y + sh * 0.68, sw, sh * 0.32);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#c89a72'; ctx.globalAlpha = 0.16; roundedRect(ctx, x + 90 + i * 118, y + sh * 0.24, 18, 100, 8); ctx.fill(); }
  ctx.globalAlpha = 1;
  const movePixels = clamp(shutter * movement * 1.8, 0, 85);
  for (let i = 5; i > 0; i--) { ctx.save(); ctx.globalAlpha = 0.04 + (1 - i / 5) * 0.07; drawPerson(ctx, x + sw * 0.58 - movePixels * i / 5, y + sh * 0.9, 0.75, '#c78467', '#dda984'); ctx.restore(); }
  drawPerson(ctx, x + sw * 0.58, y + sh * 0.9, 0.75, '#c78467', '#dda984');
  ctx.restore();
  drawFrame(ctx, x, y, sw, sh, 'rgba(238,245,239,.75)'); drawThirds(ctx, x, y, sw, sh, 'rgba(255,255,255,.22)');
  // Camera monitor UI and faux timeline, all drawn procedurally.
  ctx.fillStyle = '#ff4d4f'; ctx.beginPath(); ctx.arc(x + 24, y + 24, 6, 0, Math.PI * 2); ctx.fill(); drawText(ctx, 'REC', x + 41, y + 28, '#fff2f1', 11, '700');
  drawText(ctx, `${fps} FPS · ${Math.round(angle)}° · f/${aperture.toFixed(1)}`, x + sw - 14, y + 28, '#ffffff', 11, 'right', '700');
  drawText(ctx, `TAKE 01  ·  SHUTTER 1/${Math.round(1 / shutter)} s`, 46, 440, '#cbd4df', 10, 'left', '700');
  roundedRect(ctx, 45, 455, 625, 60, 8); ctx.fillStyle = '#0d1117'; ctx.fill();
  ctx.fillStyle = '#314657'; roundedRect(ctx, 60, 465, 440, 13, 4); ctx.fill();
  ctx.fillStyle = '#ff8d64'; roundedRect(ctx, 60, 485, 440, 7, 3); ctx.fill();
  ctx.fillStyle = '#62c7a6'; roundedRect(ctx, 60, 499, 440, 5, 2); ctx.fill();
  for (let i = 0; i < 44; i++) { const bar = 5 + (Math.sin(i * 3.4) + 1) * 7; ctx.fillStyle = '#67c7a7'; ctx.fillRect(520 + i * 3, 501 - bar, 2, bar); }
  const meterX = 735; drawText(ctx, 'CAMERA STATUS', meterX, 85, '#aeb9c5', 10, '700');
  drawMonitorRow(ctx, meterX, 120, 'FRAME RATE', `${fps} fps`, '#aee3d2');
  drawMonitorRow(ctx, meterX, 168, 'SHUTTER', `1/${Math.round(1 / shutter)} s`, '#f4d093');
  drawMonitorRow(ctx, meterX, 216, 'MOTION', `${Math.round(movement)}%`, movement > 70 ? '#ff9a7c' : '#b6d3ec');
  drawMonitorRow(ctx, meterX, 264, 'APERTURE', `f/${aperture.toFixed(1)}`, '#b9d9f0');
  drawText(ctx, 'AUDIO INPUT', meterX, 335, '#aeb9c5', 9, '700');
  for (let i = 0; i < 11; i++) { ctx.fillStyle = i < 7 ? '#59bd9a' : i < 9 ? '#e7bd6a' : '#e36e63'; roundedRect(ctx, meterX + i * 13, 352, 9, 24, 3); ctx.fill(); }
}

function drawLiveStreaming(ctx: CanvasRenderingContext2D, w: number, h: number, values: LabValues) {
  const layout = choice(values, 'layout');
  const resolution = choice(values, 'resolution');
  const bitrate = value(values, 'bitrate');
  const audio = value(values, 'audioLevel');
  const latency = value(values, 'latency');
  const minimum = resolution === '1080p' ? 6 : 3;
  const quality = clamp(bitrate / minimum, 0.15, 1);
  ctx.fillStyle = '#0b0f14'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#171c22'; ctx.fillRect(0, 0, w, 48);
  drawText(ctx, 'CONTROL ROOM · PRACTICE STREAM', 24, 30, '#e9edf0', 12, '700');
  ctx.fillStyle = '#c54e49'; roundedRect(ctx, w - 192, 14, 164, 24, 12); ctx.fill(); drawText(ctx, '● LIVE SIMULATION', w - 110, 30, '#fff6f3', 9, '700');
  const px = 22, py = 67, pw = 640, ph = 354;
  ctx.fillStyle = '#090c11'; roundedRect(ctx, px - 2, py - 2, pw + 4, ph + 4, 12); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  const stage = ctx.createLinearGradient(px, py, px + pw, py + ph); stage.addColorStop(0, '#344e68'); stage.addColorStop(0.5, '#c28a6e'); stage.addColorStop(1, '#242a36'); ctx.fillStyle = stage; ctx.fillRect(px, py, pw, ph);
  if (layout === 'presentation') {
    ctx.fillStyle = '#e7e2d7'; roundedRect(ctx, px + 62, py + 42, pw - 124, ph - 100, 8); ctx.fill();
    ctx.fillStyle = '#28343b'; ctx.font = '700 30px system-ui'; ctx.textAlign = 'center'; ctx.fillText('SHOWCASE KARYA', px + pw * 0.5, py + 145);
    ctx.fillStyle = '#667a80'; ctx.font = '18px system-ui'; ctx.fillText('Visual concept · process · result', px + pw * 0.5, py + 190);
    drawPerson(ctx, px + pw * 0.82, py + ph * 0.96, 0.38, '#364758', '#d3a080');
  } else if (layout === 'interview') {
    ctx.fillStyle = 'rgba(15,22,30,.26)'; ctx.fillRect(px + pw / 2, py, pw / 2, ph);
    drawPerson(ctx, px + pw * 0.26, py + ph * 0.9, 0.74, '#46576b', '#d6a17e');
    drawPerson(ctx, px + pw * 0.75, py + ph * 0.9, 0.74, '#5e4d5c', '#bc8169');
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.strokeRect(px + 16, py + 16, pw / 2 - 24, ph - 32); ctx.strokeRect(px + pw / 2 + 8, py + 16, pw / 2 - 24, ph - 32);
  } else {
    drawPerson(ctx, px + pw * 0.52, py + ph * 0.93, 0.96, '#46576b', '#d7a280');
    const key = ctx.createRadialGradient(px + pw * .25, py + ph * .25, 5, px + pw * .25, py + ph * .25, 230); key.addColorStop(0, 'rgba(255,206,156,.28)'); key.addColorStop(1, 'rgba(255,206,156,0)'); ctx.fillStyle = key; ctx.fillRect(px, py, pw, ph);
  }
  // Bitrate pressure is represented as compression blocks; it is not a codec simulation.
  if (quality < 0.95) {
    const block = 16 + (1 - quality) * 42;
    ctx.fillStyle = `rgba(12,15,19,${(1 - quality) * 0.25})`;
    for (let x = px + 10; x < px + pw; x += block * 2) for (let y = py + 10; y < py + ph; y += block * 2) {
      if (((Math.floor(x / block) + Math.floor(y / block)) % 3) === 0) ctx.fillRect(x, y, block * 0.55, block * 0.55);
    }
  }
  ctx.restore();
  drawFrame(ctx, px, py, pw, ph, 'rgba(255,255,255,.62)');
  roundedRect(ctx, px + 18, py + ph - 47, 240, 30, 6); ctx.fillStyle = 'rgba(5,8,12,.72)'; ctx.fill(); drawText(ctx, 'DKV SHOWCASE  ·  HOST', px + 30, py + ph - 27, '#f3f5f4', 10, '700');
  // Chat mockup
  const cx = 688, cy = 67, cw = 250, ch = 354;
  roundedRect(ctx, cx, cy, cw, ch, 12); ctx.fillStyle = '#161b22'; ctx.fill();
  drawText(ctx, 'CHAT / MODERATOR', cx + 18, cy + 24, '#eef0f2', 10, '700');
  const chats = ['Keren prosesnya!', 'Boleh tunjukkan detail?', 'Audio terdengar jelas.'];
  chats.forEach((message, index) => {
    const yy = cy + 62 + index * 63;
    ctx.fillStyle = index === 1 ? '#273440' : '#222a32'; roundedRect(ctx, cx + 14, yy, cw - 28, 48, 8); ctx.fill();
    drawText(ctx, `VIEWER ${index + 1}`, cx + 24, yy + 17, '#7fd0b4', 8, '700');
    drawText(ctx, message, cx + 24, yy + 35, '#e5e8eb', 9, '500');
  });
  ctx.fillStyle = '#25313d'; roundedRect(ctx, cx + 14, cy + ch - 52, cw - 28, 34, 8); ctx.fill(); drawText(ctx, 'Moderation controls ready', cx + 26, cy + ch - 30, '#aeb9c4', 8, '600');
  // Output status cards
  roundedRect(ctx, 22, 440, 916, 92, 12); ctx.fillStyle = '#161b22'; ctx.fill();
  drawText(ctx, 'VIDEO BITRATE', 42, 464, '#9da8b5', 8, '700'); drawText(ctx, `${bitrate.toFixed(1)} Mbps`, 42, 495, '#f1f3f4', 16, '700');
  drawText(ctx, 'OUTPUT QUALITY (ILLUSTRATIVE)', 205, 464, '#9da8b5', 8, '700');
  const barWidth = 280; roundedRect(ctx, 205, 480, barWidth, 12, 6); ctx.fillStyle = '#313943'; ctx.fill(); roundedRect(ctx, 205, 480, barWidth * quality, 12, 6); ctx.fillStyle = quality < 0.55 ? '#ef8068' : quality < 0.85 ? '#e9bd70' : '#64c9a7'; ctx.fill();
  drawText(ctx, quality < 0.55 ? 'LOW · reduce resolution or motion' : quality < 0.85 ? 'CHECK · keep upload headroom' : 'READY · run a test stream', 205, 514, '#d4d9df', 9, '600');
  drawText(ctx, 'AUDIO', 535, 464, '#9da8b5', 8, '700');
  for (let i = 0; i < 12; i++) { const active = (i + 1) * 10 <= audio; ctx.fillStyle = i > 9 ? (active ? '#f16e62' : '#472b2b') : i > 7 ? (active ? '#e8bd6d' : '#494230') : (active ? '#55bf9d' : '#263d36'); roundedRect(ctx, 535 + i * 15, 480, 11, 12, 3); ctx.fill(); }
  drawText(ctx, audio > 90 ? 'CLIP RISK' : `${Math.round(audio)}% · MONITOR`, 535, 514, audio > 90 ? '#ff9c82' : '#d4d9df', 9, '700');
  drawText(ctx, `LATENCY ${Math.round(latency)}s`, 790, 493, '#d4d9df', 12, '700');
  drawText(ctx, `${resolution} · ${layout.toUpperCase()}`, w - 24, 34, '#c5d2de', 9, '700', 'right');
}

function drawPhotoScene(ctx: CanvasRenderingContext2D, w: number, h: number, options: { sky?: string; ground?: string; subject?: string; subjectX?: number }) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72); sky.addColorStop(0, options.sky ?? '#47708a'); sky.addColorStop(1, '#d9b88d'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * 0.75, h * 0.22, 4, w * 0.75, h * 0.22, 105); sun.addColorStop(0, 'rgba(255,238,190,.95)'); sun.addColorStop(1, 'rgba(255,218,157,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h * 0.48);
  ctx.fillStyle = 'rgba(255,231,184,.8)'; ctx.beginPath(); ctx.arc(w * 0.75, h * 0.22, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#667363'; ctx.beginPath(); ctx.moveTo(0, h * 0.56); ctx.lineTo(w * 0.16, h * 0.35); ctx.lineTo(w * 0.3, h * 0.57); ctx.lineTo(w * 0.53, h * 0.33); ctx.lineTo(w * 0.69, h * 0.59); ctx.lineTo(w * 0.84, h * 0.4); ctx.lineTo(w, h * 0.58); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = options.ground ?? '#60714e'; ctx.fillRect(0, h * 0.65, w, h * 0.35);
  // Small geometric house, window, tree, and path make a reproducible photo-like scene.
  ctx.fillStyle = '#c8a277'; ctx.fillRect(w * 0.12, h * 0.45, w * 0.21, h * 0.25); ctx.fillStyle = '#744e3d'; ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.46); ctx.lineTo(w * 0.225, h * 0.34); ctx.lineTo(w * 0.35, h * 0.46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#596b72'; ctx.fillRect(w * 0.16, h * 0.51, w * 0.05, h * 0.07); ctx.fillRect(w * 0.24, h * 0.51, w * 0.05, h * 0.07); ctx.fillStyle = '#553d31'; ctx.fillRect(w * 0.21, h * 0.6, w * 0.04, h * 0.1);
  ctx.fillStyle = '#35473d'; ctx.fillRect(w * 0.86, h * 0.43, 13, h * 0.31); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(w * 0.86 + (i % 2) * 24, h * 0.4 + Math.floor(i / 2) * 28, 37, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(224,207,164,.6)'; ctx.beginPath(); ctx.moveTo(w * 0.38, h); ctx.lineTo(w * 0.5, h * 0.64); ctx.lineTo(w * 0.58, h * 0.64); ctx.lineTo(w * 0.76, h); ctx.closePath(); ctx.fill();
  drawPerson(ctx, w * (options.subjectX ?? 0.54), h * 0.86, 0.7, options.subject ?? '#343d43', '#d1a081');
  ctx.save(); const vignette = ctx.createRadialGradient(w * .5, h * .48, h * .25, w * .5, h * .5, w * .72); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,.33)'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h); ctx.restore();
}

function drawPerson(ctx: CanvasRenderingContext2D, x: number, groundY: number, scale: number, shirt = '#435564', skin = '#d1a081') {
  ctx.save(); ctx.translate(x, groundY); ctx.scale(scale, scale);
  ctx.fillStyle = '#282930'; ctx.fillRect(-28, -64, 20, 66); ctx.fillRect(8, -64, 20, 66);
  ctx.fillStyle = shirt; ctx.beginPath(); ctx.moveTo(-58, -178); ctx.quadraticCurveTo(-30, -200, 0, -188); ctx.quadraticCurveTo(34, -202, 58, -178); ctx.lineTo(72, -70); ctx.quadraticCurveTo(0, -48, -72, -70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = skin; ctx.fillRect(-15, -206, 30, 27); ctx.beginPath(); ctx.ellipse(0, -230, 38, 47, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#342e2c'; ctx.beginPath(); ctx.arc(0, -251, 37, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2d2523'; ctx.beginPath(); ctx.arc(-13, -230, 3, 0, Math.PI * 2); ctx.arc(13, -230, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = skin; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-48, -166); ctx.lineTo(-73, -97); ctx.moveTo(48, -166); ctx.lineTo(69, -103); ctx.stroke();
  ctx.fillStyle = '#1f252b'; ctx.fillRect(-37, -2, 38, 10); ctx.fillRect(4, -2, 38, 10);
  ctx.restore();
}

function drawRunner(ctx: CanvasRenderingContext2D, x: number, groundY: number, scale: number, color: string) {
  ctx.save(); ctx.translate(x, groundY); ctx.scale(scale, scale); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -68, 18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -49); ctx.lineTo(8, 9); ctx.moveTo(3, -20); ctx.lineTo(-33, -2); ctx.moveTo(3, -20); ctx.lineTo(40, -6); ctx.moveTo(8, 9); ctx.lineTo(-20, 52); ctx.moveTo(8, 9); ctx.lineTo(42, 32); ctx.stroke(); ctx.restore();
}

function drawExposureTriangle(ctx: CanvasRenderingContext2D, x: number, y: number, aperture: number, shutter: number, iso: number) {
  const labels = [`f/${aperture.toFixed(1)}`, formatShutterLocal(Math.log2(shutter * 125)), `ISO ${Math.round(iso)}`];
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 72); ctx.lineTo(x - 88, y + 64); ctx.lineTo(x + 88, y + 64); ctx.closePath(); ctx.stroke();
  const points = [[x, y - 72], [x - 88, y + 64], [x + 88, y + 64]];
  points.forEach(([px, py], index) => { ctx.fillStyle = '#ff916d'; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); drawText(ctx, labels[index] ?? '', px, py + (index === 0 ? -16 : 28), '#fff', 10, 'center', '700'); }); ctx.restore();
}

function drawHistogram(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, brightness: number) {
  roundedRect(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(12,16,21,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.moveTo(x + 10, y + h - 11); ctx.lineTo(x + w - 10, y + h - 11); ctx.stroke();
  const peak = clamp(0.5 - Math.log2(brightness) * 0.1, 0.16, 0.84);
  for (let i = 0; i < 28; i++) { const dist = (i / 27 - peak) / 0.2; const bar = Math.max(3, Math.exp(-dist * dist) * (h - 20)); ctx.fillStyle = i > 24 && brightness > 2 ? '#f46e62' : '#84d0b3'; ctx.fillRect(x + 12 + i * ((w - 24) / 28), y + h - 12 - bar, 5, bar); }
  drawText(ctx, 'HISTOGRAM PROXY', x + 10, y - 5, '#d3e4dc', 8, '700');
}

function drawTemperatureScale(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, temp: number) {
  const gradient = ctx.createLinearGradient(x, y, x + w, y); gradient.addColorStop(0, '#ff924f'); gradient.addColorStop(0.5, '#eee7cf'); gradient.addColorStop(1, '#6ca8ff');
  roundedRect(ctx, x, y, w, 9, 5); ctx.fillStyle = gradient; ctx.fill();
  const pos = x + clamp((temp - 2500) / 7500, 0, 1) * w; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pos, y + 4.5, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#283039'; ctx.lineWidth = 2; ctx.stroke();
}

function drawFovWedge(ctx: CanvasRenderingContext2D, x: number, y: number, fov: number) {
  const bounded = clamp(fov, 8, 115) * Math.PI / 180;
  ctx.save(); ctx.fillStyle = 'rgba(113,185,237,.25)'; ctx.strokeStyle = '#9bd6ef'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(bounded / 2) * 72, y - Math.cos(bounded / 2) * 72); ctx.lineTo(x + Math.sin(bounded / 2) * 72, y - Math.cos(bounded / 2) * 72); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8f1f5'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawViewfinder(ctx: CanvasRenderingContext2D, w: number, h: number) {
  drawFrame(ctx, 30, 30, w - 60, h - 60, 'rgba(255,255,255,.7)'); drawThirds(ctx, 30, 30, w - 60, h - 60, 'rgba(255,255,255,.2)');
  drawFocusBrackets(ctx, w * 0.54, h * 0.53, 56);
}

function drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
}

function drawThirds(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + w / 3, y); ctx.lineTo(x + w / 3, y + h); ctx.moveTo(x + 2 * w / 3, y); ctx.lineTo(x + 2 * w / 3, y + h); ctx.moveTo(x, y + h / 3); ctx.lineTo(x + w, y + h / 3); ctx.moveTo(x, y + 2 * h / 3); ctx.lineTo(x + w, y + 2 * h / 3); ctx.stroke(); ctx.restore();
}

function drawFocusBrackets(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save(); ctx.strokeStyle = 'rgba(234,246,232,.82)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(x - size / 2, y - size / 2, size, size); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fillStyle = '#ff966f'; ctx.fill(); ctx.restore();
}

function drawTag(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string) {
  ctx.save(); ctx.font = '700 9px system-ui, sans-serif'; const width = ctx.measureText(label).width + 22; roundedRect(ctx, x, y - 14, width, 25, 7); ctx.fillStyle = 'rgba(10,14,19,.72)'; ctx.fill(); ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 11, y - 1); ctx.restore();
}

function drawText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, color: string, size = 12, alignOrWeight: CanvasTextAlign | '400' | '500' | '600' | '700' = 'left', weightOrAlign: CanvasTextAlign | '400' | '500' | '600' | '700' = '500') {
  const weights = ['400', '500', '600', '700'];
  const alignments = ['left', 'center', 'right', 'start', 'end'];
  const weightFirst = weights.includes(alignOrWeight);
  const align = (weightFirst ? (alignments.includes(weightOrAlign) ? weightOrAlign : 'left') : alignOrWeight) as CanvasTextAlign;
  const weight = weightFirst ? alignOrWeight : (weights.includes(weightOrAlign) ? weightOrAlign : '500');
  ctx.save(); ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y); ctx.restore();
}

function drawScaleBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, label: string) {
  drawText(ctx, label, x, y - 10, '#dce3e6', 8, 'left', '700'); roundedRect(ctx, x, y, w, 6, 3); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(); roundedRect(ctx, x, y, w * clamp(ratio, 0, 1), 6, 3); ctx.fillStyle = '#ff9b74'; ctx.fill();
}

function drawMonitorRow(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, valueText: string, color: string) {
  drawText(ctx, label, x, y, '#99a6b3', 8, 'left', '700'); drawText(ctx, valueText, x, y + 21, color, 14, 'left', '700'); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.moveTo(x, y + 38); ctx.lineTo(x + 184, y + 38); ctx.stroke();
}

function applyBrightness(ctx: CanvasRenderingContext2D, w: number, h: number, factor: number) {
  if (factor < 1) { ctx.fillStyle = `rgba(0,0,0,${clamp(1 - factor, 0, 0.92)})`; ctx.fillRect(0, 0, w, h); }
  else if (factor > 1) { ctx.fillStyle = `rgba(255,255,255,${clamp(1 - 1 / factor, 0, 0.76)})`; ctx.fillRect(0, 0, w, h); }
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + w, y, x + w, y + h, radius); ctx.arcTo(x + w, y + h, x, y + h, radius); ctx.arcTo(x, y + h, x, y, radius); ctx.arcTo(x, y, x + w, y, radius); ctx.closePath();
}

function formatShutterLocal(stops: number) {
  const seconds = 2 ** stops / 125;
  return seconds >= 1 ? `${seconds.toFixed(1)} s` : `1/${Math.round(1 / seconds)}`;
}
