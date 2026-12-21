/**
 * Editorial Home / Landing View (#/)
 * Features commissioned astrolabe compass illustration, serif typography,
 * icon medallions, and a portrait strip of computing pioneers.
 */

import { getDraft, clearDraft } from '../state.js';
import { createIcon, createEditorialDivider, createPortraitFrame } from '../components/icons.js';

export function renderHomeView(container, ctx) {
  const { t, navigate, core, i18n } = ctx;
  const root = document.createElement('div');
  root.className = 'container';

  // Resume Draft Banner
  const draft = getDraft();
  if (draft) {
    const total = draft.mode === 'full' ? core.questions.length : core.questions.filter((q) => q.tier === 'quick').length;
    const answered = Object.keys(draft.answers || {}).length;
    if (answered > 0 && answered < total) {
      const banner = document.createElement('div');
      banner.className = 'resume-banner stagger-1';

      const msg = document.createElement('div');
      msg.className = 'resume-banner-text';
      msg.appendChild(createIcon('compass', 16));
      const span = document.createElement('span');
      span.textContent = t('home.resumeFound', {
        answered,
        total,
        mode: draft.mode === 'full' ? t('quiz.modeFull') : t('quiz.modeQuick'),
      });
      msg.appendChild(span);

      const actions = document.createElement('div');
      actions.className = 'resume-banner-actions';

      const resumeBtn = document.createElement('button');
      resumeBtn.type = 'button';
      resumeBtn.className = 'btn btn-primary btn-sm';
      resumeBtn.textContent = `${t('actions.resume')} (${answered}/${total})`;
      resumeBtn.addEventListener('click', () => navigate(`#/quiz?mode=${draft.mode}`));

      const newBtn = document.createElement('button');
      newBtn.type = 'button';
      newBtn.className = 'btn btn-ghost btn-sm';
      newBtn.textContent = t('actions.startNew');
      newBtn.addEventListener('click', () => {
        clearDraft();
        banner.remove();
      });

      actions.append(resumeBtn, newBtn);
      banner.append(msg, actions);
      root.appendChild(banner);
    }
  }

  // Hero Grid
  const hero = document.createElement('section');
  hero.className = 'hero-grid';

  const heroMain = document.createElement('div');
  heroMain.className = 'hero-main';

  const badge = document.createElement('span');
  badge.className = 'index-badge stagger-1';
  badge.textContent = 'Orientação de carreira em tecnologia';

  // Random editorial headline (avoids repeating the immediately previous one in the session)
  const rawHeadlines = t('home.headlines');
  const headlines = Array.isArray(rawHeadlines) && rawHeadlines.length
    ? rawHeadlines
    : [{ prefix: t('home.title'), highlight: '', suffix: '' }];

  let lastIdx = -1;
  try {
    const saved = window.sessionStorage.getItem('orthogonal:lastHeadlineIdx');
    if (saved !== null) lastIdx = Number(saved);
  } catch { /* ignore */ }

  let pickIdx = Math.floor(Math.random() * headlines.length);
  if (headlines.length > 1 && pickIdx === lastIdx) {
    pickIdx = (pickIdx + 1 + Math.floor(Math.random() * (headlines.length - 1))) % headlines.length;
  }
  try {
    window.sessionStorage.setItem('orthogonal:lastHeadlineIdx', String(pickIdx));
  } catch { /* ignore */ }

  const chosen = headlines[pickIdx];
  const h1 = document.createElement('h1');
  h1.className = 'hero-title stagger-2';
  h1.append(document.createTextNode(chosen.prefix || ''));
  if (chosen.highlight) {
    const em = document.createElement('em');
    em.textContent = chosen.highlight;
    h1.append(em);
  }
  if (chosen.suffix) {
    h1.append(document.createTextNode(chosen.suffix));
  }

  const subtitle = document.createElement('p');
  subtitle.className = 'hero-subtitle stagger-3';
  subtitle.textContent = t('home.subtitle');

  // Mode Selection Cards
  const modes = document.createElement('div');
  modes.className = 'mode-cards stagger-4';

  const makeModeCard = (mode, recommended, iconName, badgeTxt, metaTxt, titleTxt, descTxt, ctaTxt) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `mode-card corner-brackets ${recommended ? 'mode-card-recommended' : 'corner-brackets-subtle'}`;

    const top = document.createElement('div');
    const meta = document.createElement('div');
    meta.className = 'mode-card-meta';
    const tag = document.createElement('span');
    tag.className = `tag ${recommended ? 'tag-accent' : 'tag-amber'}`;
    tag.append(createIcon(iconName, 12), document.createTextNode(badgeTxt));
    const len = document.createElement('span');
    len.textContent = metaTxt;
    meta.append(tag, len);

    const title = document.createElement('div');
    title.className = 'mode-card-title';
    title.textContent = titleTxt;

    const desc = document.createElement('p');
    desc.className = 'mode-card-desc';
    desc.textContent = descTxt;

    top.append(meta, title, desc);

    const cta = document.createElement('div');
    cta.className = `btn ${recommended ? 'btn-primary' : 'btn-secondary'}`;
    cta.style.width = '100%';
    cta.append(document.createTextNode(ctaTxt), createIcon('arrowRight', 15));

    card.append(top, cta);
    card.addEventListener('click', () => {
      const existing = getDraft();
      if (existing && existing.mode !== mode) clearDraft();
      navigate(`#/quiz?mode=${mode}`);
    });
    return card;
  };

  modes.append(
    makeModeCard(
      'quick', true, 'compass',
      t('home.modeQuickBadge'), t('home.modeQuickMeta'),
      t('home.modeQuickTitle'), t('home.modeQuickDesc'),
      t('actions.startQuick')
    ),
    makeModeCard(
      'full', false, 'feather',
      t('home.modeFullBadge'), t('home.modeFullMeta'),
      t('home.modeFullTitle'), t('home.modeFullDesc'),
      t('actions.startFull')
    )
  );

  const notes = document.createElement('div');
  notes.className = 'hero-note stagger-4';
  [
    ['shield', t('home.noteAnon')],
    ['sparkles', t('home.noteNoSkill')],
    ['sun', t('home.noteFree')],
  ].forEach(([ic, txt]) => {
    const s = document.createElement('span');
    s.style.display = 'inline-flex';
    s.style.alignItems = 'center';
    s.style.gap = '5px';
    s.append(createIcon(ic, 12), document.createTextNode(txt));
    notes.appendChild(s);
  });

  heroMain.append(badge, h1, subtitle, modes, notes);

  // Hero Commissioned Editorial Illustration
  const heroVisual = document.createElement('div');
  heroVisual.className = 'hero-visual stagger-2';

  const artWrap = document.createElement('div');
  artWrap.className = 'hero-artwork-wrap';
  const artImg = document.createElement('img');
  artImg.src = './assets/editorial-hero.jpg';
  artImg.alt = 'Ilustração editorial de uma bússola celeste e astrolábio com eixos ortogonais';
  artImg.className = 'editorial-spot-img';
  artWrap.appendChild(artImg);

  const stats = document.createElement('div');
  stats.className = 'hero-stats';
  [
    ['12', 'Dimensões'],
    [String(core.careers.length), 'Carreiras'],
    [String(core.archetypes.length), 'Arquétipos'],
    [String(core.figures.length), 'Pioneiros'],
  ].forEach(([num, label]) => {
    const cell = document.createElement('div');
    cell.className = 'hero-stat';
    const n = document.createElement('div');
    n.className = 'hero-stat-num';
    n.textContent = num;
    const l = document.createElement('div');
    l.className = 'hero-stat-label';
    l.textContent = label;
    cell.append(n, l);
    stats.appendChild(cell);
  });

  heroVisual.append(artWrap, stats);
  hero.append(heroMain, heroVisual);
  root.appendChild(hero);

  // Editorial Pillars Section
  const pSec = document.createElement('section');
  pSec.className = 'section-band reveal';
  const pHead = document.createElement('div');
  pHead.className = 'section-header';
  const pHeadLeft = document.createElement('div');
  const pBadge = document.createElement('span');
  pBadge.className = 'index-badge';
  pBadge.textContent = 'Como funciona';
  const pTitle = document.createElement('h2');
  pTitle.className = 'section-title';
  pTitle.style.marginTop = '6px';
  pTitle.textContent = t('home.pillarsTitle');
  pHeadLeft.append(pBadge, pTitle);
  pHead.appendChild(pHeadLeft);
  pSec.appendChild(pHead);

  const pillarConfigs = [
    { idx: 1, icon: 'scale', cls: '' },
    { idx: 2, icon: 'bookOpen', cls: 'icon-medallion-sage' },
    { idx: 3, icon: 'compass', cls: 'icon-medallion-terracotta' },
    { idx: 4, icon: 'shield', cls: 'icon-medallion-amber' },
  ];

  const pillars = document.createElement('div');
  pillars.className = 'grid-exposed grid-cols-4';
  pillarConfigs.forEach(({ idx, icon, cls }) => {
    const card = document.createElement('div');
    card.className = 'pillar-card';
    const med = document.createElement('div');
    med.className = `icon-medallion ${cls}`;
    med.appendChild(createIcon(icon, 20));
    const h3 = document.createElement('h3');
    h3.textContent = t(`home.pillar${idx}Title`);
    const p = document.createElement('p');
    p.textContent = t(`home.pillar${idx}Desc`);
    card.append(med, h3, p);
    pillars.appendChild(card);
  });
  pSec.appendChild(pillars);
  root.appendChild(pSec);

  // Pioneers Portrait Gallery Strip
  const gSec = document.createElement('section');
  gSec.className = 'section-band reveal';
  gSec.style.borderBottom = 'none';
  const gHead = document.createElement('div');
  gHead.className = 'section-header';
  const gLeft = document.createElement('div');
  const gBadge = document.createElement('span');
  gBadge.className = 'index-badge';
  gBadge.textContent = 'Referências';
  const gTitle = document.createElement('h2');
  gTitle.className = 'section-title';
  gTitle.style.marginTop = '6px';
  gTitle.textContent = 'Pioneiros & mentes da computação no mapa';
  gLeft.append(gBadge, gTitle);

  const gBtn = document.createElement('a');
  gBtn.href = '#/catalog';
  gBtn.className = 'btn btn-secondary btn-sm';
  gBtn.append(document.createTextNode('Explorar catálogo completo'), createIcon('arrowRight', 14));
  gHead.append(gLeft, gBtn);
  gSec.appendChild(gHead);

  const featuredSlugs = ['alan-turing', 'grace-hopper', 'margaret-hamilton', 'linus-torvalds', 'fei-fei-li', 'don-norman'];
  const strip = document.createElement('div');
  strip.className = 'figures-strip';
  featuredSlugs.forEach((slug) => {
    const fCore = core.figures.find((f) => f.slug === slug);
    const fText = i18n.figures[slug];
    if (!fCore || !fText) return;
    const card = document.createElement('a');
    card.href = `#/catalog/figure/${slug}`;
    card.className = 'figure-strip-card';
    card.appendChild(createPortraitFrame(fCore.photo, fText.name, ''));
    const name = document.createElement('div');
    name.className = 'figure-strip-name';
    name.textContent = fText.name;
    const era = document.createElement('div');
    era.className = 'figure-strip-era';
    era.textContent = fCore.era;
    card.append(name, era);
    strip.appendChild(card);
  });

  gSec.appendChild(strip);
  root.appendChild(gSec);

  container.appendChild(root);
  return null;
}
