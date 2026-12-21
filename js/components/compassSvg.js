/**
 * Editorial Cartographic SVG Renderer for the 2D Prediger Orthogonal Compass
 * Warm archival parchment palette, serif quadrant watermarks, Oxford Navy axes & animated dot.
 */

import { t } from '../i18n.js';

const NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export function createCompassSvg({
  primary,
  secondary = null,
  careerMarkers = [],
  primaryLabel = null,
  secondaryLabel = null,
  interactivePreview = false,
}) {
  const wrap = document.createElement('div');
  wrap.className = 'compass-wrap';

  const size = 430;
  const pad = 54;
  const plot = size - pad * 2;
  const half = plot / 2;
  const cx = size / 2;
  const cy = size / 2;

  const toX = (val) => cx + (clamp(val, -100, 100) / 100) * half;
  const toY = (val) => cy - (clamp(val, -100, 100) / 100) * half;

  const svg = el('svg', {
    viewBox: `0 0 ${size} ${size}`,
    class: 'compass-svg',
    role: 'img',
    'aria-label': t('result.compassTitle'),
  });

  // Warm parchment folio background
  svg.appendChild(el('rect', { x: 0, y: 0, width: size, height: size, fill: '#FFFDF9' }));
  // Outer decorative frame (soft rounded)
  svg.appendChild(el('rect', { x: pad, y: pad, width: plot, height: plot, rx: 12, fill: '#F7F3EC', stroke: '#DDD4C6', 'stroke-width': 1.25 }));

  // Subtle concentric cartographic circles
  for (const r of [half * 0.35, half * 0.68, half * 0.96]) {
    svg.appendChild(el('circle', {
      cx, cy, r,
      fill: 'none',
      stroke: 'rgba(27, 59, 95, 0.08)',
      'stroke-width': 1,
      'stroke-dasharray': r === half * 0.68 ? '3 3' : 'none',
    }));
  }

  // Fine grid rules (-50, +50)
  for (const step of [-75, -50, -25, 25, 50, 75]) {
    const gx = toX(step);
    const gy = toY(step);
    const isMajor = Math.abs(step) === 50;
    svg.appendChild(el('line', {
      x1: gx, y1: pad, x2: gx, y2: pad + plot,
      stroke: isMajor ? '#DDD4C6' : 'rgba(24,22,20,0.04)',
      'stroke-width': 1,
    }));
    svg.appendChild(el('line', {
      x1: pad, y1: gy, x2: pad + plot, y2: gy,
      stroke: isMajor ? '#DDD4C6' : 'rgba(24,22,20,0.04)',
      'stroke-width': 1,
    }));
  }

  // Orthogonal axes X and Y
  svg.appendChild(el('line', { x1: pad, y1: cy, x2: pad + plot, y2: cy, stroke: '#1B3B5F', 'stroke-width': 1.35, opacity: 0.72 }));
  svg.appendChild(el('line', { x1: cx, y1: pad, x2: cx, y2: pad + plot, stroke: '#1B3B5F', 'stroke-width': 1.35, opacity: 0.72 }));

  // Subtle brass star/right-angle ornament at origin
  svg.appendChild(el('rect', { x: cx, y: cy - 10, width: 10, height: 10, fill: 'rgba(158,112,34,0.12)', stroke: '#9E7022', 'stroke-width': 1.1 }));

  // Quadrant subtle labels
  const qStyle = {
    fill: '#9C9184',
    'font-family': 'Inter, system-ui, sans-serif',
    'font-size': 9.5,
  };
  svg.appendChild(el('text', { ...qStyle, x: pad + 12, y: pad + 20 }, 'Coisas e Ideias'));
  svg.appendChild(el('text', { ...qStyle, x: pad + plot - 12, y: pad + 20, 'text-anchor': 'end' }, 'Pessoas e Ideias'));
  svg.appendChild(el('text', { ...qStyle, x: pad + 12, y: pad + plot - 12 }, 'Coisas e Dados'));
  svg.appendChild(el('text', { ...qStyle, x: pad + plot - 12, y: pad + plot - 12, 'text-anchor': 'end' }, 'Pessoas e Dados'));

  // Outer Pole Labels
  const pStyle = {
    fill: '#4C463F',
    'font-family': 'Inter, system-ui, sans-serif',
    'font-size': 9.5,
    'font-weight': 600,
    'letter-spacing': '0.06em',
  };
  svg.appendChild(el('text', { ...pStyle, x: cx, y: pad - 16, 'text-anchor': 'middle' }, t('compass.north')));
  svg.appendChild(el('text', { ...pStyle, x: cx, y: pad + plot + 22, 'text-anchor': 'middle' }, t('compass.south')));
  svg.appendChild(el('text', { ...pStyle, x: 18, y: cy, 'text-anchor': 'middle', transform: `rotate(-90 18 ${cy})` }, t('compass.west')));
  svg.appendChild(el('text', { ...pStyle, x: size - 18, y: cy, 'text-anchor': 'middle', transform: `rotate(90 ${size - 18} ${cy})` }, t('compass.east')));

  // Compass rose corner diamond ticks
  [[pad, pad], [pad + plot, pad], [pad, pad + plot], [pad + plot, pad + plot]].forEach(([x, y]) => {
    svg.appendChild(el('circle', { cx: x, cy: y, r: 2.5, fill: '#9E7022' }));
  });

  // Optional Top 3 career markers
  const placedLabels = [];
  careerMarkers.forEach((m, idx) => {
    const mx = toX(m.x);
    const my = toY(m.y);
    svg.appendChild(el('rect', {
      x: mx - 5, y: my - 5, width: 10, height: 10,
      fill: '#FFFDF9', stroke: '#1B3B5F', 'stroke-width': 1.6,
      rx: 2,
    }));

    let ly = my - 10;
    for (const prev of placedLabels) {
      if (Math.abs(mx - prev.x) < 28 && Math.abs(ly - prev.y) < 14) {
        ly = my + 19;
      }
    }
    placedLabels.push({ x: mx, y: ly });

    svg.appendChild(el('text', {
      x: mx,
      y: clamp(ly, pad + 14, pad + plot - 6),
      'text-anchor': 'middle',
      fill: '#1B3B5F',
      'font-family': 'IBM Plex Mono, monospace',
      'font-size': 9.2,
      'font-weight': 600,
    }, `#${idx + 1}`));
  });

  // Secondary Profile B (Antique Ochre diamond)
  if (secondary) {
    const sx = toX(secondary.x);
    const sy = toY(secondary.y);
    svg.appendChild(el('line', { x1: sx, y1: cy, x2: sx, y2: sy, stroke: '#9E7022', 'stroke-width': 1.1, 'stroke-dasharray': '3 3', opacity: 0.75 }));
    svg.appendChild(el('line', { x1: cx, y1: sy, x2: sx, y2: sy, stroke: '#9E7022', 'stroke-width': 1.1, 'stroke-dasharray': '3 3', opacity: 0.75 }));
    svg.appendChild(el('polygon', {
      points: `${sx},${sy - 8.5} ${sx + 8.5},${sy} ${sx},${sy + 8.5} ${sx - 8.5},${sy}`,
      fill: '#9E7022',
      stroke: '#FFFDF9',
      'stroke-width': 2,
    }));
  }

  // Primary Profile A / User (Terracotta pulsing dot)
  if (primary) {
    const ux = toX(primary.x);
    const uy = toY(primary.y);
    svg.appendChild(el('line', { x1: ux, y1: cy, x2: ux, y2: uy, stroke: '#B54834', 'stroke-width': 1.15, 'stroke-dasharray': '4 3', opacity: 0.75 }));
    svg.appendChild(el('line', { x1: cx, y1: uy, x2: ux, y2: uy, stroke: '#B54834', 'stroke-width': 1.15, 'stroke-dasharray': '4 3', opacity: 0.75 }));

    if (secondary) {
      svg.appendChild(el('line', {
        x1: ux, y1: uy, x2: toX(secondary.x), y2: toY(secondary.y),
        stroke: '#1B3B5F', 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: 0.5,
      }));
    }

    const pulse = el('circle', {
      cx: ux, cy: uy, r: 14,
      fill: 'rgba(181, 72, 52, 0.16)',
      stroke: '#B54834',
      'stroke-width': 1,
      class: 'compass-user-pulse',
    });
    svg.appendChild(pulse);
    svg.appendChild(el('circle', { cx: ux, cy: uy, r: 6.5, fill: '#B54834', stroke: '#FFFDF9', 'stroke-width': 2.2 }));
  }

  wrap.appendChild(svg);

  // Legend below SVG
  if (!interactivePreview && (primary || secondary || careerMarkers.length)) {
    const legend = document.createElement('div');
    legend.className = 'compass-legend';

    if (primary) {
      const item = document.createElement('div');
      item.className = 'compass-legend-item';
      const dot = document.createElement('span');
      dot.className = 'compass-dot compass-dot-user';
      const txt = document.createElement('span');
      txt.textContent = `${primaryLabel || t('compass.userLabel')}`;
      item.append(dot, txt);
      legend.appendChild(item);
    }

    if (secondary) {
      const item = document.createElement('div');
      item.className = 'compass-legend-item';
      const dot = document.createElement('span');
      dot.className = 'compass-dot compass-dot-b';
      const txt = document.createElement('span');
      txt.textContent = `${secondaryLabel || t('compass.profileBLabel')}`;
      item.append(dot, txt);
      legend.appendChild(item);
    }

    careerMarkers.forEach((m, idx) => {
      const item = document.createElement('div');
      item.className = 'compass-legend-item';
      const dot = document.createElement('span');
      dot.className = 'compass-dot compass-dot-career';
      const txt = document.createElement('span');
      txt.textContent = `#${idx + 1} ${m.label}`;
      item.append(dot, txt);
      legend.appendChild(item);
    });

    wrap.appendChild(legend);
  }

  return wrap;
}
