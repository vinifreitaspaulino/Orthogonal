/**
 * Editorial Dimension Bars Component (with Icons & Smooth Fill-In Animation)
 */

import { INTEREST_IDS, STYLE_IDS } from '../core/scoring.js';
import { t } from '../i18n.js';
import { createIcon, getDimensionIconName } from './icons.js';

function getTier(score) {
  if (score >= 80) return { label: t('result.tierLabels.core'), cls: 'is-core' };
  if (score >= 60) return { label: t('result.tierLabels.high'), cls: 'is-high' };
  if (score >= 35) return { label: t('result.tierLabels.moderate'), cls: '' };
  return { label: t('result.tierLabels.low'), cls: '' };
}

function appendDescriptionToggle(row, text) {
  if (!text) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'dim-desc-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  const label = document.createElement('span');
  label.textContent = 'Nota editorial';
  toggle.append(createIcon('chevronDown', 12), label);

  const desc = document.createElement('p');
  desc.className = 'dim-desc-body';
  desc.textContent = text;
  desc.hidden = true;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    desc.hidden = expanded;
  });

  row.append(toggle, desc);
}

export function renderInterestBars({
  interests,
  secondaryInterests = null,
  coreDimensions,
  dimTexts,
  showDescriptions = true,
}) {
  const list = document.createElement('div');
  list.className = 'dim-list';

  const dimMap = new Map(coreDimensions.map((d) => [d.id, d]));

  for (const id of INTEREST_IDS) {
    const val = Math.round(Number(interests[id] ?? 50));
    const coreDim = dimMap.get(id);
    const meta = dimTexts[id] || { name: id, description: '' };
    const tier = getTier(val);

    const row = document.createElement('div');
    row.className = 'dim-row';

    const head = document.createElement('div');
    head.className = 'dim-row-head';

    const title = document.createElement('div');
    title.className = 'dim-row-title';
    const icon = createIcon(getDimensionIconName(id), 16);
    if (coreDim?.colorToken) icon.style.color = `var(${coreDim.colorToken})`;
    const name = document.createElement('span');
    name.textContent = meta.name;
    title.append(icon, name);

    const valueWrap = document.createElement('div');
    valueWrap.className = 'dim-value';
    if (secondaryInterests) {
      const bVal = Math.round(Number(secondaryInterests[id] ?? 50));
      const span = document.createElement('span');
      span.style.color = 'var(--accent-primary)';
      span.textContent = `${val}%`;
      const sep = document.createElement('span');
      sep.style.color = 'var(--text-muted)';
      sep.textContent = 'vs';
      const spanB = document.createElement('span');
      spanB.style.color = 'var(--accent-secondary)';
      spanB.textContent = `${bVal}%`;
      valueWrap.append(span, sep, spanB);
    } else {
      const badge = document.createElement('span');
      badge.className = `dim-tier ${tier.cls}`;
      badge.textContent = tier.label;
      const num = document.createElement('span');
      num.textContent = `${val}%`;
      valueWrap.append(badge, num);
    }

    head.append(title, valueWrap);

    const track = document.createElement('div');
    track.className = 'bar-unipolar-track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', meta.name);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(val));

    const fill = document.createElement('div');
    fill.className = 'bar-unipolar-fill';
    fill.style.width = '0%';
    if (coreDim?.colorToken) {
      fill.style.setProperty('--bar-color', `var(${coreDim.colorToken})`);
    }
    const targetW = `${Math.max(0, Math.min(100, val))}%`;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => { fill.style.width = targetW; });
    });
    track.appendChild(fill);

    for (const tick of [25, 50, 75]) {
      const tk = document.createElement('span');
      tk.className = 'bar-tick';
      tk.style.left = `${tick}%`;
      track.appendChild(tk);
    }

    if (secondaryInterests) {
      const bVal = Math.max(0, Math.min(100, Number(secondaryInterests[id] ?? 50)));
      const marker = document.createElement('span');
      marker.className = 'bar-marker-b';
      marker.style.left = `${bVal}%`;
      marker.title = `Perfil B: ${Math.round(bVal)}%`;
      track.appendChild(marker);
    }

    row.append(head, track);
    if (showDescriptions) appendDescriptionToggle(row, meta.description);
    list.appendChild(row);
  }

  return list;
}

export function renderStyleBars({
  styles,
  secondaryStyles = null,
  dimTexts,
  showDescriptions = true,
}) {
  const list = document.createElement('div');
  list.className = 'dim-list';

  for (const id of STYLE_IDS) {
    const val = Math.max(-100, Math.min(100, Number(styles[id] ?? 0)));
    const rightPct = Math.round((val + 100) / 2);
    const leftPct = 100 - rightPct;
    const meta = dimTexts[id] || { name: id, leftPole: 'A', rightPole: 'B', description: '' };

    const row = document.createElement('div');
    row.className = 'dim-row';

    const head = document.createElement('div');
    head.className = 'dim-row-head';
    const title = document.createElement('div');
    title.className = 'dim-row-title';
    const icon = createIcon(getDimensionIconName(id), 16);
    icon.style.color = 'var(--accent-disagree)';
    const name = document.createElement('span');
    name.textContent = meta.name;
    title.append(icon, name);

    head.appendChild(title);

    const poles = document.createElement('div');
    poles.className = 'bipolar-poles';

    const leftEl = document.createElement('div');
    leftEl.className = `bipolar-pole ${val < -5 ? 'is-dominant' : ''}`;
    const leftPctEl = document.createElement('span');
    leftPctEl.className = 'bipolar-pole-pct';
    leftPctEl.textContent = `${leftPct}%`;
    const leftNameEl = document.createElement('span');
    leftNameEl.textContent = meta.leftPole;
    leftEl.append(leftPctEl, leftNameEl);

    const sep = document.createElement('span');
    sep.className = 'bipolar-sep';
    sep.textContent = '·';

    const rightEl = document.createElement('div');
    rightEl.className = `bipolar-pole ${val > 5 ? 'is-dominant' : ''}`;
    const rightNameEl = document.createElement('span');
    rightNameEl.textContent = meta.rightPole;
    const rightPctEl = document.createElement('span');
    rightPctEl.className = 'bipolar-pole-pct';
    rightPctEl.textContent = `${rightPct}%`;
    rightEl.append(rightNameEl, rightPctEl);

    poles.append(leftEl, sep, rightEl);

    const track = document.createElement('div');
    track.className = 'bar-bipolar-track';
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', meta.name);
    track.setAttribute('aria-valuemin', '-100');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(val)));

    const center = document.createElement('span');
    center.className = 'bar-bipolar-center';
    track.appendChild(center);

    const fill = document.createElement('div');
    fill.className = 'bar-bipolar-fill';
    const magPct = Math.abs(val) / 2;
    fill.style.left = '50%';
    fill.style.width = '0%';

    let targetLeft = '50%';
    let targetWidth = '0%';
    if (Math.abs(val) < 4) {
      fill.classList.add('is-balanced');
      targetLeft = '48.5%';
      targetWidth = '3%';
    } else if (val > 0) {
      targetLeft = '50%';
      targetWidth = `${magPct}%`;
    } else {
      fill.classList.add('is-left');
      targetLeft = `${50 - magPct}%`;
      targetWidth = `${magPct}%`;
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        fill.style.left = targetLeft;
        fill.style.width = targetWidth;
      });
    });

    track.appendChild(fill);

    if (secondaryStyles) {
      const bVal = Math.max(-100, Math.min(100, Number(secondaryStyles[id] ?? 0)));
      const bPos = (bVal + 100) / 2;
      const marker = document.createElement('span');
      marker.className = 'bar-marker-b';
      marker.style.left = `${bPos}%`;
      marker.title = `Perfil B: ${bVal > 0 ? '+' : ''}${Math.round(bVal)}`;
      track.appendChild(marker);
    }

    row.append(head, poles, track);
    if (showDescriptions) appendDescriptionToggle(row, meta.description);
    list.appendChild(row);
  }

  return list;
}
