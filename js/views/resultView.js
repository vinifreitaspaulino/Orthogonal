/**
 * Editorial Result Dashboard View (#/result?v=<token>&m=quick|full)
 * Features framed portrait photo of closest computing figure, archetype medallion,
 * animated 2D compass, animated 12D bars, and Top 5 career matches.
 */

import { decodeProfile } from '../core/codec.js';
import { buildProfileFromScores } from '../core/scoring.js';
import { rankMatches } from '../core/matching.js';
import { computeCompass } from '../core/compass.js';
import { createCompassSvg } from '../components/compassSvg.js';
import { renderInterestBars, renderStyleBars } from '../components/dimensionBars.js';
import { renderProfileCard } from '../exporters/cardCanvas.js';
import { showToast } from '../components/toast.js';
import {
  createIcon,
  createEditorialDivider,
  createPortraitFrame,
  getArchetypeIconName,
  getDimensionIconName,
  getCategoryIconName,
} from '../components/icons.js';
import { sanitizeLabel } from '../state.js';

export function renderResultView(container, ctx) {
  const { route, core, i18n, t, navigate } = ctx;
  const token = route.query.get('v') || '';
  const modeParam = route.query.get('m');
  const decoded = decodeProfile(token);

  const root = document.createElement('div');
  root.className = 'container';

  if (!decoded) {
    const pad = document.createElement('div');
    pad.className = 'container-padded';
    const empty = document.createElement('div');
    empty.className = 'empty-state corner-brackets';
    const badge = document.createElement('span');
    badge.className = 'index-badge';
    badge.textContent = 'ERR · TOKEN INVÁLIDO';
    const h2 = document.createElement('h2');
    h2.textContent = t('result.invalidTitle');
    const p = document.createElement('p');
    p.textContent = t('result.invalidBody');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = t('actions.startQuick');
    btn.addEventListener('click', () => navigate('#/quiz?mode=quick'));
    empty.append(badge, h2, p, btn);
    pad.appendChild(empty);
    root.appendChild(pad);
    container.appendChild(root);
    return null;
  }

  const profile = buildProfileFromScores(decoded.scores, core.careers);
  const compass = computeCompass(profile.normalizedVector);
  const careerMatches = rankMatches(profile.normalizedVector, core.careers, { limit: 5 });
  const archetypeMatch = rankMatches(profile.normalizedVector, core.archetypes, { limit: 1 })[0];
  const figureMatch = rankMatches(profile.normalizedVector, core.figures, { limit: 1 })[0];

  const careerBySlug = new Map(core.careers.map((c) => [c.slug, c]));
  const figureBySlug = new Map(core.figures.map((f) => [f.slug, f]));
  const archText = i18n.archetypes[archetypeMatch.slug];
  const figCore = figureBySlug.get(figureMatch.slug);
  const figText = i18n.figures[figureMatch.slug];

  // Low differentiation notice
  if (profile.isLowDifferentiation) {
    const warn = document.createElement('div');
    warn.className = 'callout callout-amber';
    warn.style.marginTop = '24px';
    const wt = document.createElement('div');
    wt.className = 'callout-title';
    wt.append(createIcon('alert', 14), document.createTextNode(t('result.lowDiffTitle')));
    const wb = document.createElement('p');
    wb.textContent = t('result.lowDiffBody');
    warn.append(wt, wb);
    root.appendChild(warn);
  }

  // Hero: Archetype + Real Portrait of Closest Figure + 2D Compass
  const hero = document.createElement('section');
  hero.className = 'result-hero';

  const archPanel = document.createElement('div');
  archPanel.className = 'result-archetype-panel corner-brackets stagger-1';

  const topMetaRow = document.createElement('div');
  topMetaRow.style.display = 'flex';
  topMetaRow.style.flexWrap = 'wrap';
  topMetaRow.style.gap = '8px';
  topMetaRow.style.alignItems = 'center';

  const resBadge = document.createElement('span');
  resBadge.className = 'index-badge';
  resBadge.textContent = 'Seu perfil';

  const quadTag = document.createElement('span');
  quadTag.className = 'tag tag-accent';
  quadTag.textContent = t(`compass.quadrants.${compass.quadrantId}`);
  topMetaRow.append(resBadge, quadTag);

  // Archetype Header with Medallion
  const archHead = document.createElement('div');
  archHead.style.display = 'flex';
  archHead.style.alignItems = 'center';
  archHead.style.gap = '14px';
  const med = document.createElement('div');
  med.className = 'icon-medallion icon-medallion-terracotta';
  med.style.width = '52px';
  med.style.height = '52px';
  med.appendChild(createIcon(getArchetypeIconName(archetypeMatch.slug), 24));
  const archHeadTxt = document.createElement('div');
  const archSubBadge = document.createElement('span');
  archSubBadge.className = 'index-badge index-badge-muted';
  archSubBadge.textContent = 'Arquétipo principal';
  const archTitle = document.createElement('h1');
  archTitle.className = 'result-archetype-title';
  archTitle.textContent = archText.name;
  archHeadTxt.append(archSubBadge, archTitle);
  archHead.append(med, archHeadTxt);

  const archTagline = document.createElement('div');
  archTagline.className = 'result-archetype-tagline';
  archTagline.textContent = archText.tagline;

  const archDesc = document.createElement('p');
  archDesc.className = 'result-archetype-desc';
  archDesc.textContent = archText.description;

  const archLink = document.createElement('a');
  archLink.href = `#/catalog/archetype/${archetypeMatch.slug}`;
  archLink.className = 'btn btn-ghost btn-sm';
  archLink.style.alignSelf = 'flex-start';
  archLink.append(document.createTextNode(t('actions.viewDetails')), createIcon('arrowRight', 14));

  // Nearest Figure Mini-Card WITH REAL PORTRAIT PHOTO
  const figCard = document.createElement('a');
  figCard.href = `#/catalog/figure/${figureMatch.slug}`;
  figCard.className = 'figure-mini-card';

  figCard.appendChild(createPortraitFrame(figCore?.photo || '', figText.name, 'portrait-avatar'));

  const figInfo = document.createElement('div');
  figInfo.className = 'figure-mini-info';

  const figBadge = document.createElement('span');
  figBadge.className = 'index-badge';
  figBadge.style.color = 'var(--accent-secondary)';
  figBadge.textContent = 'Figura mais próxima';

  const figHead = document.createElement('div');
  figHead.className = 'figure-mini-head';
  const figName = document.createElement('div');
  figName.className = 'figure-mini-name';
  figName.textContent = figText.name;
  const figPct = document.createElement('span');
  figPct.className = 'tag tag-amber';
  figPct.textContent = `${Math.round(figureMatch.score)}%`;
  figHead.append(figName, figPct);

  const figRole = document.createElement('div');
  figRole.style.fontSize = '0.86rem';
  figRole.style.color = 'var(--text-secondary)';
  figRole.textContent = figText.role;

  const figDisc = document.createElement('div');
  figDisc.style.fontFamily = 'var(--font-mono)';
  figDisc.style.fontSize = '0.62rem';
  figDisc.style.color = 'var(--text-muted)';
  figDisc.textContent = t('result.figureDisclaimer');

  figInfo.append(figBadge, figHead, figRole, figDisc);
  figCard.appendChild(figInfo);

  archPanel.append(topMetaRow, archHead, archTagline, archDesc, archLink, figCard);

  // Right Panel: 2D Compass
  const compassPanel = document.createElement('div');
  compassPanel.className = 'result-compass-panel corner-brackets corner-brackets-subtle stagger-2';
  const compHead = document.createElement('div');
  compHead.style.width = '100%';
  compHead.style.maxWidth = '440px';
  compHead.style.display = 'flex';
  compHead.style.justifyContent = 'space-between';
  compHead.style.alignItems = 'center';

  const compTitle = document.createElement('span');
  compTitle.className = 'index-badge';
  compTitle.textContent = t('result.compassTitle');
  compHead.append(compTitle);

  const top3Markers = careerMatches.slice(0, 3).map((m) => {
    const cCore = careerBySlug.get(m.slug);
    const cPos = computeCompass(cCore.targetVector);
    const cTitle = i18n.careers[m.slug]?.title || m.slug;
    const shortTitle = cTitle.replace(/^(Engenheiro\(a\) de |Engenheiro\(a\) |Desenvolvedor\(a\) |Especialista em |Arquiteto\(a\) de |Cientista de |Analista de |Pesquisador\(a\) em |Designer de |Fundador\(a\) )/, '');
    return { x: cPos.x, y: cPos.y, label: shortTitle };
  });

  compassPanel.append(compHead, createCompassSvg({ primary: compass, careerMarkers: top3Markers }));
  hero.append(archPanel, compassPanel);
  root.appendChild(hero);

  // Action Bar
  const actionBar = document.createElement('div');
  actionBar.className = 'action-bar';

  const exportToggleBtn = document.createElement('button');
  exportToggleBtn.type = 'button';
  exportToggleBtn.className = 'btn btn-primary btn-sm';
  exportToggleBtn.append(createIcon('download', 14), document.createTextNode(t('actions.exportPng')));

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn btn-secondary btn-sm';
  copyBtn.append(createIcon('link', 14), document.createTextNode(t('actions.copyLink')));
  copyBtn.addEventListener('click', async () => {
    const url = `${window.location.origin}${window.location.pathname}#/result?v=${encodeURIComponent(token)}${modeParam ? `&m=${modeParam}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('toasts.linkCopied'), 'success');
    } catch {
      showToast(t('toasts.copyFailed'), 'amber');
    }
  });

  const compareBtn = document.createElement('button');
  compareBtn.type = 'button';
  compareBtn.className = 'btn btn-secondary btn-sm';
  compareBtn.append(createIcon('compare', 14), document.createTextNode(t('actions.compareWith')));
  compareBtn.addEventListener('click', () => navigate(`#/compare?a=${encodeURIComponent(token)}`));

  const printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.className = 'btn btn-ghost btn-sm';
  printBtn.append(createIcon('printer', 14), document.createTextNode(t('actions.printPdf')));
  printBtn.addEventListener('click', () => window.print());

  const retakeBtn = document.createElement('button');
  retakeBtn.type = 'button';
  retakeBtn.className = 'btn btn-ghost btn-sm';
  retakeBtn.append(createIcon('rotateCcw', 14), document.createTextNode(t('actions.retake')));
  retakeBtn.addEventListener('click', () => navigate('#/quiz?mode=quick'));

  actionBar.append(exportToggleBtn, copyBtn, compareBtn, printBtn, retakeBtn);
  root.appendChild(actionBar);

  // Collapsible Export PNG Popover
  const exportPopover = document.createElement('div');
  exportPopover.className = 'export-popover';
  exportPopover.hidden = true;

  const field = document.createElement('div');
  field.className = 'export-popover-field';
  const fLabel = document.createElement('label');
  fLabel.htmlFor = 'export-name-input';
  fLabel.className = 'export-popover-label';
  fLabel.textContent = t('result.exportLabel');
  const fInput = document.createElement('input');
  fInput.id = 'export-name-input';
  fInput.type = 'text';
  fInput.maxLength = 30;
  fInput.className = 'input-field';
  fInput.placeholder = t('result.exportPlaceholder');
  field.append(fLabel, fInput);

  const downloadBtn = document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.className = 'btn btn-primary';
  downloadBtn.append(createIcon('download', 15), document.createTextNode(t('actions.downloadPng')));

  const cancelExportBtn = document.createElement('button');
  cancelExportBtn.type = 'button';
  cancelExportBtn.className = 'btn btn-ghost';
  cancelExportBtn.textContent = t('actions.cancel');

  downloadBtn.addEventListener('click', async () => {
    downloadBtn.disabled = true;
    try {
      const displayName = sanitizeLabel(fInput.value, 30);
      const blob = await renderProfileCard({
        displayName,
        token,
        profile,
        compass,
        archetypeMatch,
        archetypeText: archText,
        figureText: figText,
        figurePhoto: figCore?.photo || null,
        dimTexts: i18n.dimensions,
        topCareers: careerMatches.slice(0, 3).map((m) => ({
          match: m,
          text: i18n.careers[m.slug],
        })),
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'orthogonal-perfil.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(t('toasts.pngExported'), 'success');
      exportPopover.hidden = true;
    } catch (err) {
      console.error('[Export PNG]', err);
      showToast(t('toasts.pngFailed'), 'error');
    } finally {
      downloadBtn.disabled = false;
    }
  });

  exportToggleBtn.addEventListener('click', () => {
    exportPopover.hidden = !exportPopover.hidden;
    if (!exportPopover.hidden) fInput.focus();
  });
  cancelExportBtn.addEventListener('click', () => { exportPopover.hidden = true; });

  exportPopover.append(field, downloadBtn, cancelExportBtn);
  root.appendChild(exportPopover);

  // Distinctive Traits Section
  const traitsSec = document.createElement('section');
  traitsSec.className = 'section-band reveal';
  const trHead = document.createElement('div');
  trHead.className = 'section-header';
  const trLeft = document.createElement('div');
  const trBadge = document.createElement('span');
  trBadge.className = 'index-badge';
  trBadge.textContent = 'Destaques';
  const trTitle = document.createElement('h2');
  trTitle.className = 'section-title';
  trTitle.style.marginTop = '4px';
  trTitle.textContent = t('result.traitsTitle');
  trLeft.append(trBadge, trTitle);
  trHead.appendChild(trLeft);

  const traitsGrid = document.createElement('div');
  traitsGrid.className = 'traits-grid';
  profile.distinctiveTraits.forEach((trait) => {
    const cell = document.createElement('div');
    cell.className = 'trait-cell';
    const dimMeta = i18n.dimensions[trait.dimensionId];
    const isInterest = trait.dimensionId.startsWith('D');
    const pctDelta = Math.round(trait.deltaFromMean * (isInterest ? 50 : 100));
    const sign = pctDelta >= 0 ? '+' : '';

    const code = document.createElement('span');
    code.className = 'dim-code';
    code.style.display = 'inline-flex';
    code.style.alignItems = 'center';
    code.style.gap = '6px';
    code.append(createIcon(getDimensionIconName(trait.dimensionId), 14), document.createTextNode(dimMeta?.name || trait.dimensionId));

    const delta = document.createElement('div');
    delta.className = 'trait-delta';
    delta.textContent = `${sign}${pctDelta} pts vs. média`;

    const cue = document.createElement('p');
    cue.style.fontSize = '0.9rem';
    cue.style.color = 'var(--text-secondary)';
    cue.textContent = isInterest
      ? (trait.deltaFromMean >= 0 ? dimMeta?.highCue || '' : dimMeta?.lowCue || '')
      : (trait.deltaFromMean >= 0 ? dimMeta?.rightCue || '' : dimMeta?.leftCue || '');

    cell.append(code, delta, cue);
    traitsGrid.appendChild(cell);
  });

  traitsSec.append(trHead, traitsGrid);
  root.appendChild(traitsSec);

  // 12 Dimensions Split in Two Clear Blocks
  const dimsSec = document.createElement('section');
  dimsSec.className = 'section-band reveal';
  const dimsGrid = document.createElement('div');
  dimsGrid.className = 'grid-exposed grid-cols-2';

  const blockA = document.createElement('div');
  const blockAHead = document.createElement('div');
  blockAHead.className = 'section-header';
  const aLeft = document.createElement('div');
  const aBadge = document.createElement('span');
  aBadge.className = 'index-badge';
  aBadge.textContent = '0 a 100';
  const aTitle = document.createElement('h2');
  aTitle.className = 'section-title';
  aTitle.style.marginTop = '4px';
  aTitle.textContent = t('result.dimsInterestTitle');
  aLeft.append(aBadge, aTitle);
  blockAHead.appendChild(aLeft);
  const aNote = document.createElement('p');
  aNote.style.fontSize = '0.88rem';
  aNote.style.color = 'var(--text-muted)';
  aNote.style.fontStyle = 'italic';
  aNote.style.marginBottom = '14px';
  aNote.textContent = t('result.dimsInterestNote');
  blockA.append(
    blockAHead,
    aNote,
    renderInterestBars({ interests: profile.interests, coreDimensions: core.dimensions, dimTexts: i18n.dimensions })
  );

  const blockB = document.createElement('div');
  const blockBHead = document.createElement('div');
  blockBHead.className = 'section-header';
  const bLeft = document.createElement('div');
  const bBadge = document.createElement('span');
  bBadge.className = 'index-badge';
  bBadge.textContent = 'Preferências';
  const bTitle = document.createElement('h2');
  bTitle.className = 'section-title';
  bTitle.style.marginTop = '4px';
  bTitle.textContent = t('result.dimsStyleTitle');
  bLeft.append(bBadge, bTitle);
  blockBHead.appendChild(bLeft);
  const bNote = document.createElement('p');
  bNote.style.fontSize = '0.88rem';
  bNote.style.color = 'var(--text-muted)';
  bNote.style.fontStyle = 'italic';
  bNote.style.marginBottom = '14px';
  bNote.textContent = t('result.dimsStyleNote');
  blockB.append(
    blockBHead,
    bNote,
    renderStyleBars({ styles: profile.styles, dimTexts: i18n.dimensions })
  );

  dimsGrid.append(blockA, blockB);
  dimsSec.appendChild(dimsGrid);
  root.appendChild(dimsSec);

  // Top 5 Compatible Specialties
  const careersSec = document.createElement('section');
  careersSec.className = 'section-band reveal';
  careersSec.style.borderBottom = 'none';
  const cHead = document.createElement('div');
  cHead.className = 'section-header';
  const cLeft = document.createElement('div');
  const cBadge = document.createElement('span');
  cBadge.className = 'index-badge';
  cBadge.textContent = 'Sugestões';
  const cTitle = document.createElement('h2');
  cTitle.className = 'section-title';
  cTitle.style.marginTop = '4px';
  cTitle.textContent = t('result.careersTitle');
  cLeft.append(cBadge, cTitle);
  cHead.appendChild(cLeft);

  const disc = document.createElement('div');
  disc.className = 'callout';
  disc.style.marginBottom = '22px';
  disc.textContent = t('result.careersDisclaimer');

  const rankList = document.createElement('div');
  rankList.className = 'careers-rank-list';

  careerMatches.forEach((m, idx) => {
    const cCore = careerBySlug.get(m.slug);
    const cText = i18n.careers[m.slug];
    const card = document.createElement('article');
    card.className = `career-rank-card ${idx === 0 ? 'corner-brackets' : ''}`;

    const head = document.createElement('div');
    head.className = 'career-rank-head';

    const left = document.createElement('div');
    const num = document.createElement('div');
    num.className = 'career-rank-num';
    num.style.display = 'flex';
    num.style.alignItems = 'center';
    num.style.gap = '6px';
    num.append(
      createIcon(getCategoryIconName(cCore.category), 13),
      document.createTextNode(`#${idx + 1} · ${t(`catalog.categories.${cCore.category}`)}`)
    );
    const title = document.createElement('h3');
    title.className = 'career-rank-title';
    title.textContent = cText.title;
    const tagl = document.createElement('p');
    tagl.style.fontSize = '0.94rem';
    tagl.style.color = 'var(--text-secondary)';
    tagl.style.fontStyle = 'italic';
    tagl.style.marginTop = '4px';
    tagl.textContent = cText.tagline;
    left.append(num, title, tagl);

    const scoreBox = document.createElement('div');
    scoreBox.className = 'career-rank-score';
    const pct = document.createElement('div');
    pct.className = 'career-rank-pct';
    pct.textContent = `${Math.round(m.score)}%`;
    scoreBox.append(pct);

    head.append(left, scoreBox);

    const bar = document.createElement('div');
    bar.className = 'career-rank-bar';
    const fill = document.createElement('div');
    fill.className = 'career-rank-bar-fill';
    fill.style.width = '0%';
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => { fill.style.width = `${Math.max(0, Math.min(100, m.score))}%`; });
    });
    bar.appendChild(fill);

    const insights = document.createElement('div');
    insights.className = 'career-insights';

    const alignBox = document.createElement('div');
    alignBox.className = 'insight-box insight-agree';
    const alignH = document.createElement('strong');
    alignH.append(createIcon('check', 12), document.createTextNode(t('result.alignLabel')));
    const alignTxt = document.createElement('span');
    alignTxt.textContent = m.topAlignments.map((id) => i18n.dimensions[id]?.name || id).join(' · ');
    alignBox.append(alignH, alignTxt);

    const fricBox = document.createElement('div');
    fricBox.className = 'insight-box insight-friction';
    const fricH = document.createElement('strong');
    fricH.append(createIcon('alert', 12), document.createTextNode(t('result.frictionLabel')));
    const fricTxt = document.createElement('span');
    fricTxt.textContent = m.topFrictions.map((id) => i18n.dimensions[id]?.name || id).join(' · ');
    fricBox.append(fricH, fricTxt);

    insights.append(alignBox, fricBox);

    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.justifyContent = 'flex-end';

    const link = document.createElement('a');
    link.href = `#/catalog/career/${m.slug}`;
    link.className = 'btn btn-secondary btn-sm';
    link.append(document.createTextNode(t('actions.viewDetails')), createIcon('arrowRight', 13));

    footer.append(link);

    card.append(head, bar, insights, footer);
    rankList.appendChild(card);
  });

  careersSec.append(cHead, disc, rankList);
  root.appendChild(careersSec);

  container.appendChild(root);
  return null;
}
