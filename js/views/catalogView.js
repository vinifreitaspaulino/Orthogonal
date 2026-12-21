/**
 * Editorial Explorable Catalog & Detail View
 * Features spot illustration banner, category icons, archetype medallions,
 * and real archival portrait photography for all 12 computing figures.
 */

import { denormalizeVector } from '../core/scoring.js';
import { computeCompass } from '../core/compass.js';
import { createCompassSvg } from '../components/compassSvg.js';
import { renderInterestBars, renderStyleBars } from '../components/dimensionBars.js';
import {
  createIcon,
  createEditorialDivider,
  createPortraitFrame,
  getCategoryIconName,
  getArchetypeIconName,
} from '../components/icons.js';

function normalizeSearch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function makeListSection(title, iconName, items) {
  const box = document.createElement('div');
  box.className = 'detail-card';
  const h3 = document.createElement('h3');
  h3.className = 'index-badge';
  h3.style.marginBottom = '14px';
  h3.append(createIcon(iconName, 13), document.createTextNode(title));
  const ul = document.createElement('ul');
  ul.className = 'detail-list';
  (items || []).forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    ul.appendChild(li);
  });
  box.append(h3, ul);
  return box;
}

function renderDetail(root, type, slug, ctx) {
  const { core, i18n, t, navigate } = ctx;

  const backBar = document.createElement('div');
  backBar.className = 'action-bar';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'btn btn-ghost btn-sm';
  backBtn.append(createIcon('arrowLeft', 14), document.createTextNode(t('actions.backToCatalog')));
  backBtn.addEventListener('click', () => navigate('#/catalog'));
  backBar.appendChild(backBtn);
  root.appendChild(backBar);

  if (type === 'career') {
    const item = core.careers.find((c) => c.slug === slug);
    const txt = i18n.careers[slug];
    if (!item || !txt) { navigate('#/catalog'); return; }

    const { interests, styles } = denormalizeVector(item.targetVector);
    const compass = computeCompass(item.targetVector);

    const hero = document.createElement('section');
    hero.className = 'result-hero';

    const left = document.createElement('div');
    left.className = 'result-archetype-panel corner-brackets';
    const meta = document.createElement('div');
    meta.style.display = 'flex';
    meta.style.flexWrap = 'wrap';
    meta.style.gap = '6px';
    [
      `O*NET ${item.onetCode}`,
      `RIASEC ${item.riasecCode}`,
      `CC2020 ${item.cc2020Domain}`,
    ].forEach((m) => {
      const tg = document.createElement('span');
      tg.className = 'tag tag-accent';
      tg.textContent = m;
      meta.appendChild(tg);
    });

    const headRow = document.createElement('div');
    headRow.style.display = 'flex';
    headRow.style.alignItems = 'center';
    headRow.style.gap = '14px';
    const med = document.createElement('div');
    med.className = 'icon-medallion';
    med.style.width = '50px';
    med.style.height = '50px';
    med.appendChild(createIcon(getCategoryIconName(item.category), 22));
    const h1 = document.createElement('h1');
    h1.className = 'result-archetype-title';
    h1.style.fontSize = 'clamp(1.7rem, 3.2vw, 2.45rem)';
    h1.textContent = txt.title;
    headRow.append(med, h1);

    const tagl = document.createElement('div');
    tagl.className = 'result-archetype-tagline';
    tagl.textContent = txt.tagline;
    const sum = document.createElement('p');
    sum.className = 'result-archetype-desc';
    sum.textContent = txt.summary;
    const sfiaWrap = document.createElement('div');
    sfiaWrap.style.display = 'flex';
    sfiaWrap.style.flexWrap = 'wrap';
    sfiaWrap.style.gap = '6px';
    item.sfiaSkills.forEach((sk) => {
      const tg = document.createElement('span');
      tg.className = 'tag';
      tg.textContent = `SFIA:${sk}`;
      sfiaWrap.appendChild(tg);
    });
    left.append(meta, headRow, tagl, sum, sfiaWrap);

    const right = document.createElement('div');
    right.className = 'result-compass-panel corner-brackets corner-brackets-subtle';
    const cl = document.createElement('span');
    cl.className = 'index-badge';
    cl.textContent = 'Posição na bússola';
    right.append(cl, createCompassSvg({ primary: compass, primaryLabel: 'Perfil alvo' }));

    hero.append(left, right);
    root.appendChild(hero);

    const band1 = document.createElement('section');
    band1.className = 'section-band';
    const g1 = document.createElement('div');
    g1.className = 'grid-exposed grid-cols-3';
    g1.append(
      makeListSection(t('catalog.detail.dailyWork'), 'clock', txt.dailyWork),
      makeListSection(t('catalog.detail.energizers'), 'sparkles', txt.energizers),
      makeListSection(t('catalog.detail.frictionPoints'), 'alert', txt.frictionPoints)
    );
    band1.appendChild(g1);
    root.appendChild(band1);

    const band2 = document.createElement('section');
    band2.className = 'section-band';
    const g2 = document.createElement('div');
    g2.className = 'grid-exposed grid-cols-2';
    g2.append(
      makeListSection(t('catalog.detail.beginnerPath'), 'flag', txt.beginnerPath),
      makeListSection(t('catalog.detail.seniorPath'), 'award', txt.seniorPath)
    );
    band2.appendChild(g2);
    root.appendChild(band2);

    const vecSec = document.createElement('section');
    vecSec.className = 'section-band';
    const vecHead = document.createElement('div');
    vecHead.className = 'section-header';
    const vb = document.createElement('span');
    vb.className = 'index-badge';
    vb.append(createIcon('layers', 13), document.createTextNode(t('catalog.detail.expectedVector')));
    vecHead.appendChild(vb);
    vecSec.appendChild(vecHead);

    const vecGrid = document.createElement('div');
    vecGrid.className = 'grid-exposed grid-cols-2';
    vecGrid.append(
      renderInterestBars({ interests, coreDimensions: core.dimensions, dimTexts: i18n.dimensions, showDescriptions: false }),
      renderStyleBars({ styles, dimTexts: i18n.dimensions, showDescriptions: false })
    );
    vecSec.appendChild(vecGrid);
    root.appendChild(vecSec);

    if (txt.relatedSlugs?.length) {
      const relBar = document.createElement('div');
      relBar.className = 'action-bar';
      relBar.style.borderBottom = 'none';
      const lbl = document.createElement('span');
      lbl.className = 'index-badge';
      lbl.style.marginRight = '8px';
      lbl.textContent = `${t('catalog.detail.related')}:`;
      relBar.appendChild(lbl);
      txt.relatedSlugs.forEach((rs) => {
        const rText = i18n.careers[rs];
        if (!rText) return;
        const a = document.createElement('a');
        a.href = `#/catalog/career/${rs}`;
        a.className = 'btn btn-secondary btn-sm';
        a.textContent = rText.title;
        relBar.appendChild(a);
      });
      root.appendChild(relBar);
    }
    return;
  }

  if (type === 'archetype') {
    const item = core.archetypes.find((a) => a.slug === slug);
    const txt = i18n.archetypes[slug];
    if (!item || !txt) { navigate('#/catalog'); return; }
    const { interests, styles } = denormalizeVector(item.targetVector);
    const compass = computeCompass(item.targetVector);

    const hero = document.createElement('section');
    hero.className = 'result-hero';
    const left = document.createElement('div');
    left.className = 'result-archetype-panel corner-brackets';
    const headRow = document.createElement('div');
    headRow.style.display = 'flex';
    headRow.style.alignItems = 'center';
    headRow.style.gap = '14px';
    const med = document.createElement('div');
    med.className = 'icon-medallion icon-medallion-terracotta';
    med.style.width = '54px';
    med.style.height = '54px';
    med.appendChild(createIcon(getArchetypeIconName(slug), 25));
    const tWrap = document.createElement('div');
    const b = document.createElement('span');
    b.className = 'index-badge';
    b.textContent = 'ARQUÉTIPO VETORIAL';
    const h1 = document.createElement('h1');
    h1.className = 'result-archetype-title';
    h1.textContent = txt.name;
    tWrap.append(b, h1);
    headRow.append(med, tWrap);

    const tagl = document.createElement('div');
    tagl.className = 'result-archetype-tagline';
    tagl.textContent = txt.tagline;
    const desc = document.createElement('p');
    desc.className = 'result-archetype-desc';
    desc.textContent = txt.description;
    left.append(headRow, tagl, desc);

    const right = document.createElement('div');
    right.className = 'result-compass-panel corner-brackets corner-brackets-subtle';
    right.appendChild(createCompassSvg({ primary: compass, primaryLabel: txt.name }));
    hero.append(left, right);
    root.appendChild(hero);

    const band1 = document.createElement('section');
    band1.className = 'section-band';
    const g1 = document.createElement('div');
    g1.className = 'grid-exposed grid-cols-3';
    g1.append(
      makeListSection(t('catalog.detail.keyTraits'), 'sparkles', txt.keyTraits),
      makeListSection(t('catalog.detail.signatureStrengths'), 'award', txt.signatureStrengths),
      makeListSection(t('catalog.detail.watchOuts'), 'alert', txt.watchOuts)
    );
    band1.appendChild(g1);
    root.appendChild(band1);

    const band2 = document.createElement('section');
    band2.className = 'section-band';
    const vecGrid = document.createElement('div');
    vecGrid.className = 'grid-exposed grid-cols-2';
    vecGrid.append(
      renderInterestBars({ interests, coreDimensions: core.dimensions, dimTexts: i18n.dimensions, showDescriptions: false }),
      renderStyleBars({ styles, dimTexts: i18n.dimensions, showDescriptions: false })
    );
    band2.appendChild(vecGrid);
    root.appendChild(band2);

    const relBar = document.createElement('div');
    relBar.className = 'action-bar';
    relBar.style.borderBottom = 'none';
    (txt.relatedCareers || []).forEach((rs) => {
      const rText = i18n.careers[rs];
      if (!rText) return;
      const a = document.createElement('a');
      a.href = `#/catalog/career/${rs}`;
      a.className = 'btn btn-secondary btn-sm';
      a.textContent = rText.title;
      relBar.appendChild(a);
    });
    root.appendChild(relBar);
    return;
  }

  if (type === 'figure') {
    const item = core.figures.find((f) => f.slug === slug);
    const txt = i18n.figures[slug];
    if (!item || !txt) { navigate('#/catalog'); return; }
    const { interests, styles } = denormalizeVector(item.targetVector);
    const compass = computeCompass(item.targetVector);

    const hero = document.createElement('section');
    hero.className = 'result-hero';
    const left = document.createElement('div');
    left.className = 'result-archetype-panel corner-brackets';
    const b = document.createElement('span');
    b.className = 'index-badge';
    b.style.color = 'var(--accent-secondary)';
    b.append(createIcon('star', 13), document.createTextNode(`PIONEIRO · ${item.era}`));
    const h1 = document.createElement('h1');
    h1.className = 'result-archetype-title';
    h1.textContent = txt.name;
    const role = document.createElement('div');
    role.className = 'result-archetype-tagline';
    role.style.color = 'var(--accent-secondary)';
    role.textContent = txt.role;
    const sum = document.createElement('p');
    sum.className = 'result-archetype-desc';
    sum.textContent = txt.summary;
    const contrib = document.createElement('div');
    contrib.className = 'callout callout-amber';
    const ct = document.createElement('div');
    ct.className = 'callout-title';
    ct.textContent = t('catalog.detail.contribution');
    const cp = document.createElement('p');
    cp.textContent = txt.contribution;
    contrib.append(ct, cp);
    const disc = document.createElement('p');
    disc.className = 'dim-code';
    disc.textContent = t('catalog.detail.figureNote');
    left.append(b, h1, role, sum, contrib, disc);

    // Framed archival portrait right side
    const right = document.createElement('div');
    right.className = 'result-compass-panel';
    right.style.background = 'transparent';
    right.style.border = 'none';
    right.style.boxShadow = 'none';
    const pFrame = createPortraitFrame(item.photo || '', txt.name, 'portrait-hero-frame');
    const cap = document.createElement('div');
    cap.className = 'portrait-caption';
    cap.textContent = `FIG. — ${txt.name} (${item.era})`;
    right.append(pFrame, cap);

    hero.append(left, right);
    root.appendChild(hero);

    const band2 = document.createElement('section');
    band2.className = 'section-band';
    const vecGrid = document.createElement('div');
    vecGrid.className = 'grid-exposed grid-cols-2';
    vecGrid.append(
      renderInterestBars({ interests, coreDimensions: core.dimensions, dimTexts: i18n.dimensions, showDescriptions: false }),
      renderStyleBars({ styles, dimTexts: i18n.dimensions, showDescriptions: false })
    );
    band2.appendChild(vecGrid);
    root.appendChild(band2);

    const compSec = document.createElement('section');
    compSec.className = 'section-band';
    compSec.style.display = 'flex';
    compSec.style.flexDirection = 'column';
    compSec.style.alignItems = 'center';
    compSec.style.gap = '12px';
    const cl = document.createElement('span');
    cl.className = 'index-badge';
    cl.textContent = 'Posição na bússola';
    compSec.append(cl, createCompassSvg({ primary: compass, primaryLabel: txt.name }));
    root.appendChild(compSec);

    const relBar = document.createElement('div');
    relBar.className = 'action-bar';
    relBar.style.borderBottom = 'none';
    (txt.relatedCareers || []).forEach((rs) => {
      const rText = i18n.careers[rs];
      if (!rText) return;
      const a = document.createElement('a');
      a.href = `#/catalog/career/${rs}`;
      a.className = 'btn btn-secondary btn-sm';
      a.textContent = rText.title;
      relBar.appendChild(a);
    });
    root.appendChild(relBar);
  }
}

export function renderCatalogView(container, ctx) {
  const { route, core, i18n, t } = ctx;
  const root = document.createElement('div');
  root.className = 'container';

  if (route.segments.length >= 3) {
    renderDetail(root, route.segments[1], route.segments[2], ctx);
    container.appendChild(root);
    return null;
  }

  let activeTab = 'careers';
  let activeCategory = 'all';
  let query = '';

  // Editorial Header with Spot Illustration
  const head = document.createElement('div');
  head.className = 'editorial-page-header';
  const headText = document.createElement('div');
  const badge = document.createElement('span');
  badge.className = 'index-badge';
  badge.textContent = 'Explorar';
  const h1 = document.createElement('h1');
  h1.className = 'editorial-page-title';
  h1.textContent = t('catalog.title');
  const sub = document.createElement('p');
  sub.className = 'editorial-page-subtitle';
  sub.textContent = t('catalog.subtitle');
  headText.append(badge, h1, sub);

  const headArt = document.createElement('div');
  headArt.className = 'editorial-banner-art';
  const art = document.createElement('img');
  art.src = './assets/editorial-catalog.jpg';
  art.alt = 'Ilustração editorial do caderno de esboços, lupa e instrumentos de arquitetura';
  art.className = 'editorial-spot-img';
  headArt.appendChild(art);

  head.append(headText, headArt);
  root.appendChild(head);

  const controls = document.createElement('div');
  controls.className = 'catalog-controls';

  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.setAttribute('role', 'tablist');

  const tabDefs = [
    { id: 'careers', icon: 'briefcase', label: t('catalog.tabCareers') },
    { id: 'archetypes', icon: 'award', label: t('catalog.tabArchetypes') },
    { id: 'figures', icon: 'users', label: t('catalog.tabFigures') },
  ];

  const tabButtons = {};
  tabDefs.forEach((td) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab-btn';
    btn.setAttribute('role', 'tab');
    btn.append(createIcon(td.icon, 14), document.createTextNode(td.label));
    btn.addEventListener('click', () => {
      activeTab = td.id;
      activeCategory = 'all';
      renderContent();
    });
    tabButtons[td.id] = btn;
    tabs.appendChild(btn);
  });

  const searchWrap = document.createElement('div');
  searchWrap.style.minWidth = '240px';
  searchWrap.style.flex = '1';
  searchWrap.style.maxWidth = '380px';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'input-field';
  searchInput.placeholder = t('catalog.searchPlaceholder');
  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    renderContent();
  });
  searchWrap.appendChild(searchInput);

  controls.append(tabs, searchWrap);
  root.appendChild(controls);

  const filterRow = document.createElement('div');
  filterRow.className = 'filter-row';
  root.appendChild(filterRow);

  const gridSlot = document.createElement('div');
  root.appendChild(gridSlot);

  const categories = Object.keys(t('catalog.categories'));

  const renderContent = () => {
    Object.entries(tabButtons).forEach(([id, btn]) => {
      const isActive = id === activeTab;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    filterRow.innerHTML = '';
    if (activeTab === 'careers') {
      filterRow.hidden = false;
      categories.forEach((catId) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `filter-chip ${activeCategory === catId ? 'is-active' : ''}`;
        chip.append(createIcon(getCategoryIconName(catId), 12), document.createTextNode(t(`catalog.categories.${catId}`)));
        chip.addEventListener('click', () => {
          activeCategory = catId;
          renderContent();
        });
        filterRow.appendChild(chip);
      });
    } else {
      filterRow.hidden = true;
    }

    const q = normalizeSearch(query);
    gridSlot.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'grid-exposed grid-cols-3';

    let items = [];
    if (activeTab === 'careers') {
      items = core.careers.filter((c) => {
        if (activeCategory !== 'all' && c.category !== activeCategory) return false;
        if (!q) return true;
        const tx = i18n.careers[c.slug];
        return normalizeSearch(`${tx.title} ${tx.tagline} ${c.onetCode} ${c.riasecCode} ${c.sfiaSkills.join(' ')} ${c.cc2020Domain}`).includes(q);
      });

      items.forEach((c) => {
        const tx = i18n.careers[c.slug];
        const card = document.createElement('a');
        card.href = `#/catalog/career/${c.slug}`;
        card.className = 'catalog-card';
        const top = document.createElement('div');
        top.style.display = 'flex';
        top.style.alignItems = 'center';
        const med = document.createElement('div');
        med.className = 'icon-medallion';
        med.style.width = '38px';
        med.style.height = '38px';
        med.appendChild(createIcon(getCategoryIconName(c.category), 18));
        top.append(med);

        const h3 = document.createElement('h3');
        h3.textContent = tx.title;
        const p = document.createElement('p');
        p.textContent = tx.tagline;
        const foot = document.createElement('div');
        foot.className = 'catalog-card-footer';
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = t(`catalog.categories.${c.category}`);
        foot.append(tag, createIcon('arrowRight', 14));
        card.append(top, h3, p, foot);
        grid.appendChild(card);
      });
    } else if (activeTab === 'archetypes') {
      items = core.archetypes.filter((a) => {
        if (!q) return true;
        const tx = i18n.archetypes[a.slug];
        return normalizeSearch(`${tx.name} ${tx.tagline} ${tx.description}`).includes(q);
      });
      items.forEach((a) => {
        const tx = i18n.archetypes[a.slug];
        const card = document.createElement('a');
        card.href = `#/catalog/archetype/${a.slug}`;
        card.className = 'catalog-card';
        const med = document.createElement('div');
        med.className = 'icon-medallion icon-medallion-terracotta';
        med.appendChild(createIcon(getArchetypeIconName(a.slug), 20));
        const h3 = document.createElement('h3');
        h3.textContent = tx.name;
        const p = document.createElement('p');
        p.textContent = tx.tagline;
        const foot = document.createElement('div');
        foot.className = 'catalog-card-footer';
        const tag = document.createElement('span');
        tag.className = 'dim-code';
        tag.textContent = t('actions.viewDetails');
        foot.append(tag, createIcon('arrowRight', 14));
        card.append(med, h3, p, foot);
        grid.appendChild(card);
      });
    } else {
      items = core.figures.filter((f) => {
        if (!q) return true;
        const tx = i18n.figures[f.slug];
        return normalizeSearch(`${tx.name} ${tx.role} ${tx.summary} ${f.era}`).includes(q);
      });
      items.forEach((f) => {
        const tx = i18n.figures[f.slug];
        const card = document.createElement('a');
        card.href = `#/catalog/figure/${f.slug}`;
        card.className = 'catalog-card';
        card.appendChild(createPortraitFrame(f.photo || '', tx.name, 'portrait-card-media'));
        const top = document.createElement('div');
        top.className = 'index-badge';
        top.style.color = 'var(--accent-secondary)';
        top.textContent = f.era;
        const h3 = document.createElement('h3');
        h3.textContent = tx.name;
        const p = document.createElement('p');
        p.textContent = tx.role;
        const foot = document.createElement('div');
        foot.className = 'catalog-card-footer';
        const tag = document.createElement('span');
        tag.className = 'dim-code';
        tag.textContent = t('actions.viewDetails');
        foot.append(tag, createIcon('arrowRight', 14));
        card.append(top, h3, p, foot);
        grid.appendChild(card);
      });
    }

    if (!items.length) {
      const pad = document.createElement('div');
      pad.className = 'section-body';
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const h2 = document.createElement('h2');
      h2.textContent = t('catalog.emptyTitle');
      const p = document.createElement('p');
      p.textContent = t('catalog.emptyBody');
      const clr = document.createElement('button');
      clr.type = 'button';
      clr.className = 'btn btn-secondary btn-sm';
      clr.textContent = t('actions.clearFilter');
      clr.addEventListener('click', () => {
        query = '';
        searchInput.value = '';
        activeCategory = 'all';
        renderContent();
      });
      empty.append(h2, p, clr);
      pad.appendChild(empty);
      gridSlot.appendChild(pad);
    } else {
      gridSlot.appendChild(grid);
    }
  };

  renderContent();
  container.appendChild(root);
  return null;
}
