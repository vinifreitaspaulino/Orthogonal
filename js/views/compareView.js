/**
 * Profile Comparator View (#/compare?a=<tokenA>&b=<tokenB>&na=<nameA>&nb=<nameB>)
 */

import { decodeProfile, extractTokenFromInput } from '../core/codec.js';
import { buildProfileFromScores } from '../core/scoring.js';
import { compareVectors } from '../core/matching.js';
import { computeCompass } from '../core/compass.js';
import { sanitizeLabel } from '../state.js';
import { createCompassSvg } from '../components/compassSvg.js';
import { renderInterestBars, renderStyleBars } from '../components/dimensionBars.js';
import { showToast } from '../components/toast.js';
import { createIcon } from '../components/icons.js';

export function renderCompareView(container, ctx) {
  const { route, core, i18n, t, navigate } = ctx;

  const initialA = route.query.get('a') || '';
  const initialB = route.query.get('b') || '';
  const initialNameA = sanitizeLabel(route.query.get('na') || '', 30);
  const initialNameB = sanitizeLabel(route.query.get('nb') || '', 30);

  const root = document.createElement('div');
  root.className = 'container';

  // Header band
  const head = document.createElement('div');
  head.className = 'editorial-page-header editorial-page-header-solo';
  const headText = document.createElement('div');
  const badge = document.createElement('span');
  badge.className = 'index-badge';
  badge.textContent = 'Comparação';
  const h1 = document.createElement('h1');
  h1.className = 'editorial-page-title';
  h1.textContent = t('compare.title');
  const sub = document.createElement('p');
  sub.className = 'editorial-page-subtitle';
  sub.textContent = t('compare.subtitle');
  headText.append(badge, h1, sub);
  head.appendChild(headText);
  root.appendChild(head);

  // Input form
  const formBand = document.createElement('div');
  formBand.className = 'section-band section-body';

  const form = document.createElement('form');
  form.className = 'compare-form';

  const makeFieldGroup = (idPrefix, labelTxt, defaultToken, defaultName) => {
    const g = document.createElement('div');
    g.className = 'compare-field-group';
    const lbl = document.createElement('label');
    lbl.htmlFor = `${idPrefix}-token`;
    lbl.className = 'index-badge';
    if (idPrefix === 'cmp-b') lbl.style.color = 'var(--accent-secondary)';
    lbl.textContent = labelTxt;

    const nameIn = document.createElement('input');
    nameIn.id = `${idPrefix}-name`;
    nameIn.type = 'text';
    nameIn.maxLength = 30;
    nameIn.className = 'input-field';
    nameIn.placeholder = t('compare.namePlaceholder');
    nameIn.value = defaultName;

    const tokIn = document.createElement('input');
    tokIn.id = `${idPrefix}-token`;
    tokIn.type = 'text';
    tokIn.className = 'input-field';
    tokIn.placeholder = t('compare.tokenPlaceholder');
    tokIn.value = defaultToken;

    g.append(lbl, nameIn, tokIn);
    return { g, nameIn, tokIn };
  };

  const fieldA = makeFieldGroup('cmp-a', t('compare.profileALabel'), initialA, initialNameA);
  const fieldB = makeFieldGroup('cmp-b', t('compare.profileBLabel'), initialB, initialNameB);
  form.append(fieldA.g, fieldB.g);

  const errorBox = document.createElement('p');
  errorBox.className = 'font-mono';
  errorBox.style.fontSize = '0.75rem';
  errorBox.style.color = '#F87171';
  errorBox.style.marginTop = '12px';
  errorBox.hidden = true;

  const actions = document.createElement('div');
  actions.style.display = 'flex';
  actions.style.flexWrap = 'wrap';
  actions.style.gap = '10px';
  actions.style.marginTop = '16px';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary btn-sm';
  submitBtn.append(createIcon('compare', 14), document.createTextNode(t('actions.compareNow')));
  actions.appendChild(submitBtn);

  form.append(actions);
  formBand.append(form, errorBox);
  root.appendChild(formBand);

  const resultsSlot = document.createElement('div');
  root.appendChild(resultsSlot);

  const renderComparison = (tokA, tokB, nameA, nameB) => {
    resultsSlot.innerHTML = '';
    const decA = decodeProfile(tokA);
    const decB = decodeProfile(tokB);
    if (!decA || !decB) return;

    const profA = buildProfileFromScores(decA.scores, core.careers);
    const profB = buildProfileFromScores(decB.scores, core.careers);
    const cmpA = computeCompass(profA.normalizedVector);
    const cmpB = computeCompass(profB.normalizedVector);
    const diff = compareVectors(profA.normalizedVector, profB.normalizedVector);

    const safeA = sanitizeLabel(nameA, 30) || t('compass.profileALabel');
    const safeB = sanitizeLabel(nameB, 30) || t('compass.profileBLabel');

    // Score banner
    const banner = document.createElement('div');
    banner.className = 'compare-score-banner';

    const leftScore = document.createElement('div');
    const sBadge = document.createElement('span');
    sBadge.className = 'index-badge';
    sBadge.textContent = t('compare.similarityLabel');
    const bigPct = document.createElement('div');
    bigPct.className = 'compare-big-pct';
    bigPct.textContent = `${Math.round(diff.similarityPct)}%`;
    const subMeta = document.createElement('div');
    subMeta.className = 'dim-code';
    subMeta.textContent = `${safeA} e ${safeB}`;
    leftScore.append(sBadge, bigPct, subMeta);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary btn-sm';
    copyBtn.append(createIcon('link', 14), document.createTextNode(t('actions.copyCompareLink')));
    copyBtn.addEventListener('click', async () => {
      const qs = new URLSearchParams({ a: tokA, b: tokB });
      if (sanitizeLabel(nameA, 30)) qs.set('na', sanitizeLabel(nameA, 30));
      if (sanitizeLabel(nameB, 30)) qs.set('nb', sanitizeLabel(nameB, 30));
      const url = `${window.location.origin}${window.location.pathname}#/compare?${qs.toString()}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast(t('toasts.compareLinkCopied'), 'success');
      } catch {
        showToast(t('toasts.copyFailed'), 'amber');
      }
    });

    banner.append(leftScore, copyBtn);
    resultsSlot.appendChild(banner);

    // Compass + Overlap/Divergence
    const topGrid = document.createElement('section');
    topGrid.className = 'grid-exposed grid-cols-2';

    const compassCell = document.createElement('div');
    compassCell.className = 'section-body';
    compassCell.style.display = 'flex';
    compassCell.style.flexDirection = 'column';
    compassCell.style.alignItems = 'center';
    compassCell.style.gap = '12px';
    const cLabel = document.createElement('span');
    cLabel.className = 'index-badge';
    cLabel.textContent = t('compare.compassTitle');
    compassCell.append(
      cLabel,
      createCompassSvg({
        primary: cmpA,
        secondary: cmpB,
        primaryLabel: safeA,
        secondaryLabel: safeB,
      })
    );

    const insightsCell = document.createElement('div');
    insightsCell.className = 'section-body';
    insightsCell.style.display = 'flex';
    insightsCell.style.flexDirection = 'column';
    insightsCell.style.gap = '20px';

    const makeInsightBlock = (titleTxt, dimIds, tagClass) => {
      const wrap = document.createElement('div');
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.gap = '10px';
      const h3 = document.createElement('h3');
      h3.className = 'index-badge';
      h3.textContent = titleTxt;
      wrap.appendChild(h3);
      dimIds.forEach((id) => {
        const row = document.createElement('div');
        row.className = 'dim-row';
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        const nm = document.createElement('span');
        nm.textContent = i18n.dimensions[id]?.name || id;
        const dVal = Math.round(Math.abs(diff.deltas[id] * (id.startsWith('D') ? 50 : 100)));
        const tg = document.createElement('span');
        tg.className = `tag ${tagClass}`;
        tg.textContent = `Δ ${dVal} pts`;
        row.append(nm, tg);
        wrap.appendChild(row);
      });
      return wrap;
    };

    insightsCell.append(
      makeInsightBlock(t('compare.overlapTitle'), diff.biggestOverlap, 'tag-green'),
      makeInsightBlock(t('compare.divergenceTitle'), diff.biggestDivergence, 'tag-amber')
    );

    topGrid.append(compassCell, insightsCell);
    resultsSlot.appendChild(topGrid);

    // 12 Dimension Bars with Profile B markers
    const barsHead = document.createElement('div');
    barsHead.className = 'section-header';
    const bBadge = document.createElement('span');
    bBadge.className = 'index-badge';
    bBadge.textContent = t('compare.barsTitle');
    const bLegend = document.createElement('span');
    bLegend.className = 'dim-code';
    bLegend.textContent = `BARRA = ${safeA}  ·  ▼ ÂMBAR = ${safeB}`;
    barsHead.append(bBadge, bLegend);
    resultsSlot.appendChild(barsHead);

    const barsGrid = document.createElement('section');
    barsGrid.className = 'grid-exposed grid-cols-2';
    const colA = document.createElement('div');
    colA.className = 'section-body';
    colA.appendChild(renderInterestBars({
      interests: profA.interests,
      secondaryInterests: profB.interests,
      coreDimensions: core.dimensions,
      dimTexts: i18n.dimensions,
      showDescriptions: false,
    }));
    const colB = document.createElement('div');
    colB.className = 'section-body';
    colB.appendChild(renderStyleBars({
      styles: profA.styles,
      secondaryStyles: profB.styles,
      dimTexts: i18n.dimensions,
      showDescriptions: false,
    }));
    barsGrid.append(colA, colB);
    resultsSlot.appendChild(barsGrid);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const tokA = extractTokenFromInput(fieldA.tokIn.value);
    const tokB = extractTokenFromInput(fieldB.tokIn.value);
    if (!tokA || !tokB) {
      errorBox.textContent = t('compare.invalidHint');
      errorBox.hidden = false;
      return;
    }
    errorBox.hidden = true;
    const qs = new URLSearchParams({ a: tokA, b: tokB });
    const nA = sanitizeLabel(fieldA.nameIn.value, 30);
    const nB = sanitizeLabel(fieldB.nameIn.value, 30);
    if (nA) qs.set('na', nA);
    if (nB) qs.set('nb', nB);
    navigate(`#/compare?${qs.toString()}`);
  });

  if (extractTokenFromInput(initialA) && extractTokenFromInput(initialB)) {
    renderComparison(
      extractTokenFromInput(initialA),
      extractTokenFromInput(initialB),
      initialNameA,
      initialNameB
    );
  }

  container.appendChild(root);
  return null;
}
