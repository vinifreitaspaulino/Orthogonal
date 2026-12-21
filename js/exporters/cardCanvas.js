/**
 * Editorial Light-Paper HTML5 Canvas 2D Shareable Card Exporter (1080x1350)
 * Warm archival ivory canvas, Playfair Display + Source Serif 4 + IBM Plex Mono,
 * embedded portrait photo of closest computing figure, and double folio rules.
 */

import { INTEREST_IDS, STYLE_IDS } from '../core/scoring.js';
import { sanitizeLabel } from '../state.js';

const COLORS = {
  bg: '#F7F3EC',
  surface: '#FFFDF9',
  elevated: '#EFE9DD',
  line: '#DDD4C6',
  lineStrong: '#C3B7A4',
  ink: '#181614',
  textSec: '#4C463F',
  muted: '#766D62',
  navy: '#1B3B5F',
  terracotta: '#B54834',
  ochre: '#9E7022',
  sage: '#2A6048',
  dimColors: {
    D01: '#1B3B5F',
    D02: '#8C4A3A',
    D03: '#2A6048',
    D04: '#3D5A73',
    D05: '#A63A32',
    D06: '#9E7022',
  },
};

function wrapCanvasText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(last).width > maxWidth) {
      last = last.slice(0, -4) + '…';
    }
    lines[maxLines - 1] = last;
  }
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > br) {
    sw = img.height * br;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / br;
    sy = (img.height - sh) * 0.2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawCardScene(ctx, payload, width, portraitImg) {
  const s = width / 1080;
  ctx.save();
  ctx.scale(s, s);

  const W = 1080;
  const H = 1350;
  const M = 52;
  const innerW = W - M * 2;

  // Warm archival cotton paper background
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper dot texture
  ctx.fillStyle = 'rgba(27,59,95,0.035)';
  for (let gx = 18; gx < W; gx += 32) {
    for (let gy = 18; gy < H; gy += 32) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Classic double folio frame
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(M, M, innerW, H - M * 2);
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(M + 8, M + 8, innerW - 16, H - M * 2 - 16);

  // Masthead Header
  const headerH = 92;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(M + 9, M + 9, innerW - 18, headerH - 9);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(M + 8, M + headerH);
  ctx.lineTo(M + innerW - 8, M + headerH);
  ctx.stroke();

  // Soft brand circle dot + wordmark
  ctx.fillStyle = COLORS.terracotta;
  ctx.beginPath();
  ctx.arc(M + 42, M + 52, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 34px "Playfair Display", Georgia, serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('Orthogonal', M + 62, M + 62);

  ctx.font = '500 15px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'right';
  const safeName = sanitizeLabel(payload.displayName || '', 30);
  ctx.fillText(safeName ? safeName : 'Perfil de carreira', M + innerW - 32, M + 57);
  ctx.textAlign = 'left';

  // Archetype Hero Card + Portrait
  const archY = M + headerH + 30;
  const archH = 212;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(M + 28, archY, innerW - 56, archH);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(M + 28, archY, innerW - 56, archH);

  // Inner terracotta accent line
  ctx.fillStyle = COLORS.terracotta;
  ctx.fillRect(M + 28, archY, 6, archH);

  const portraitW = 128;
  const portraitH = 160;
  const textMaxW = innerW - 56 - 64 - (portraitImg ? portraitW + 24 : 0);

  ctx.font = '600 14px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.terracotta;
  ctx.fillText('Arquétipo principal', M + 58, archY + 42);

  ctx.font = '700 48px "Playfair Display", Georgia, serif';
  ctx.fillStyle = COLORS.ink;
  const archLines = wrapCanvasText(ctx, payload.archetypeText.name, textMaxW, 1);
  ctx.fillText(archLines[0] || '', M + 58, archY + 100);

  ctx.font = 'italic 22px "Playfair Display", Georgia, serif';
  ctx.fillStyle = COLORS.terracotta;
  const tagLines = wrapCanvasText(ctx, payload.archetypeText.tagline, textMaxW, 1);
  ctx.fillText(tagLines[0] || '', M + 58, archY + 138);

  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = COLORS.ochre;
  ctx.fillText(`✦ FIGURA PRÓXIMA: ${payload.figureText.name.toUpperCase()}`, M + 58, archY + 178);

  if (portraitImg) {
    const pxImg = M + innerW - 52 - portraitW;
    const pyImg = archY + (archH - portraitH) / 2;
    ctx.fillStyle = COLORS.elevated;
    ctx.fillRect(pxImg - 5, pyImg - 5, portraitW + 10, portraitH + 10);
    ctx.strokeStyle = COLORS.lineStrong;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pxImg - 5, pyImg - 5, portraitW + 10, portraitH + 10);
    ctx.save();
    ctx.filter = 'sepia(18%) contrast(1.04)';
    drawCoverImage(ctx, portraitImg, pxImg, pyImg, portraitW, portraitH);
    ctx.restore();
  }

  // Middle Row: Compass + Top 3 Careers
  const midY = archY + archH + 28;
  const midH = 382;
  const leftW = 414;
  const rightX = M + 28 + leftW + 24;
  const rightW = innerW - 56 - leftW - 24;

  // Compass Card
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(M + 28, midY, leftW, midH);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(M + 28, midY, leftW, midH);

  ctx.font = '600 14px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.navy;
  ctx.fillText('Bússola de perfis', M + 48, midY + 34);
  ctx.textAlign = 'left';

  const plotSize = 266;
  const px = M + 28 + (leftW - plotSize) / 2;
  const py = midY + 66;
  const pcx = px + plotSize / 2;
  const pcy = py + plotSize / 2;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(px, py, plotSize, plotSize);
  ctx.strokeStyle = COLORS.navy;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, plotSize, plotSize);

  // Subtle concentric circles
  ctx.strokeStyle = 'rgba(27,59,95,0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(pcx, pcy, plotSize * 0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pcx, pcy, plotSize * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Axes
  ctx.strokeStyle = COLORS.navy;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, pcy); ctx.lineTo(px + plotSize, pcy);
  ctx.moveTo(pcx, py); ctx.lineTo(pcx, py + plotSize);
  ctx.stroke();

  ctx.strokeStyle = COLORS.ochre;
  ctx.strokeRect(pcx, pcy - 10, 10, 10);

  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = COLORS.navy;
  ctx.textAlign = 'center';
  ctx.fillText('IDEIAS', pcx, py - 10);
  ctx.fillText('DADOS', pcx, py + plotSize + 20);
  ctx.textAlign = 'left';
  ctx.fillText('COISAS', px, py + plotSize + 38);
  ctx.textAlign = 'right';
  ctx.fillText('PESSOAS', px + plotSize, py + plotSize + 38);
  ctx.textAlign = 'left';

  const ux = pcx + (Math.max(-100, Math.min(100, payload.compass.x)) / 100) * (plotSize / 2);
  const uy = pcy - (Math.max(-100, Math.min(100, payload.compass.y)) / 100) * (plotSize / 2);

  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = COLORS.terracotta;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ux, pcy); ctx.lineTo(ux, uy);
  ctx.moveTo(pcx, uy); ctx.lineTo(ux, uy);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(181,72,52,0.2)';
  ctx.beginPath();
  ctx.arc(ux, uy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.terracotta;
  ctx.beginPath();
  ctx.arc(ux, uy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.surface;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Top 3 Careers Card
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(rightX, midY, rightW, midH);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.strokeRect(rightX, midY, rightW, midH);

  ctx.font = '600 14px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.navy;
  ctx.fillText('Carreiras compatíveis', rightX + 24, midY + 34);

  let cy = midY + 68;
  payload.topCareers.slice(0, 3).forEach((item, idx) => {
    const cardH = 88;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(rightX + 20, cy, rightW - 40, cardH);
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(rightX + 20, cy, rightW - 40, cardH);

    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = COLORS.terracotta;
    ctx.fillText(`Nº 0${idx + 1}`, rightX + 34, cy + 27);

    ctx.font = '700 26px "Playfair Display", Georgia, serif';
    ctx.fillStyle = COLORS.navy;
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(item.match.score)}%`, rightX + rightW - 34, cy + 31);
    ctx.textAlign = 'left';

    ctx.font = '600 18px "Source Serif 4", Georgia, serif';
    ctx.fillStyle = COLORS.ink;
    const tLines = wrapCanvasText(ctx, item.text.title, rightW - 76, 1);
    ctx.fillText(tLines[0] || '', rightX + 34, cy + 57);

    const bw = rightW - 68;
    ctx.fillStyle = COLORS.elevated;
    ctx.fillRect(rightX + 34, cy + 70, bw, 7);
    ctx.fillStyle = idx === 0 ? COLORS.navy : COLORS.ochre;
    ctx.fillRect(rightX + 34, cy + 70, (bw * Math.max(0, Math.min(100, item.match.score))) / 100, 7);

    cy += cardH + 14;
  });

  // Bottom 12 Dimensions Grid
  const botY = midY + midH + 28;
  const botH = 408;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(M + 28, botY, innerW - 56, botH);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.strokeRect(M + 28, botY, innerW - 56, botH);

  const halfCol = (innerW - 56 - 72) / 2;
  const col1X = M + 52;
  const col2X = col1X + halfCol + 24;

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(col2X - 12, botY + 24);
  ctx.lineTo(col2X - 12, botY + botH - 24);
  ctx.stroke();

  ctx.font = '600 13px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.navy;
  ctx.fillText('Interesses', col1X, botY + 38);
  ctx.fillText('Estilo de trabalho', col2X, botY + 38);

  let rowY = botY + 72;
  INTEREST_IDS.forEach((id) => {
    const val = Math.round(Number(payload.profile.interests[id] ?? 50));
    const name = payload.dimTexts[id]?.shortName || id;

    ctx.font = '600 15px "Inter", system-ui, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(name, col1X, rowY);
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = COLORS.textSec;
    ctx.textAlign = 'right';
    ctx.fillText(`${val}%`, col1X + halfCol, rowY);
    ctx.textAlign = 'left';

    ctx.fillStyle = COLORS.elevated;
    ctx.fillRect(col1X, rowY + 10, halfCol, 12);
    ctx.fillStyle = COLORS.dimColors[id] || COLORS.navy;
    ctx.fillRect(col1X, rowY + 10, (halfCol * val) / 100, 12);

    rowY += 54;
  });

  rowY = botY + 72;
  STYLE_IDS.forEach((id) => {
    const val = Math.max(-100, Math.min(100, Number(payload.profile.styles[id] ?? 0)));
    const rightPct = Math.round((val + 100) / 2);
    const leftPct = 100 - rightPct;
    const meta = payload.dimTexts[id];
    const leftLabel = (meta?.leftPole || '').split(' ')[0];
    const rightLabel = (meta?.rightPole || '').split(' ')[0];

    ctx.font = '600 12.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = val < -4 ? COLORS.ink : COLORS.muted;
    ctx.fillText(`${leftPct}% ${leftLabel}`, col2X, rowY);
    ctx.fillStyle = val > 4 ? COLORS.ink : COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`${rightLabel} ${rightPct}%`, col2X + halfCol, rowY);
    ctx.textAlign = 'left';

    ctx.fillStyle = COLORS.elevated;
    ctx.fillRect(col2X, rowY + 10, halfCol, 12);

    const midBar = col2X + halfCol / 2;
    const mag = (Math.abs(val) / 100) * (halfCol / 2);
    if (val >= 0) {
      ctx.fillStyle = COLORS.terracotta;
      ctx.fillRect(midBar, rowY + 10, Math.max(2, mag), 12);
    } else {
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(midBar - mag, rowY + 10, Math.max(2, mag), 12);
    }

    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midBar, rowY + 7);
    ctx.lineTo(midBar, rowY + 25);
    ctx.stroke();

    rowY += 54;
  });

  // Colophon Footer
  const footY = H - M - 32;
  ctx.font = '500 14px "Inter", system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('Anônimo e 100% local', M + 28, footY);
  ctx.textAlign = 'right';
  ctx.font = 'italic 16px "Playfair Display", Georgia, serif';
  ctx.fillStyle = COLORS.textSec;
  ctx.fillText('Orthogonal', M + innerW - 28, footY);
  ctx.textAlign = 'left';

  ctx.restore();
}

export async function renderProfileCard(payload) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch { /* ignore */ }
  }

  const portraitImg = await loadImage(payload.figurePhoto);

  const attempts = [
    { width: 1080, height: 1350 },
    { width: 720, height: 900 },
  ];

  for (const { width, height } of attempts) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      drawCardScene(ctx, payload, width, portraitImg);

      const blob = await new Promise((resolve) => {
        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob((b) => resolve(b), 'image/png');
        } else {
          resolve(null);
        }
      });

      if (blob) return blob;

      const dataUrl = canvas.toDataURL('image/png');
      const res = await fetch(dataUrl);
      return await res.blob();
    } catch {
      // fallback
    }
  }

  throw new Error('Canvas PNG export failed');
}
