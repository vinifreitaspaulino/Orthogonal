/**
 * Editorial Masthead Header, Mobile Drawer & Colophon Footer
 */

import { t } from '../i18n.js';
import { createIcon } from './icons.js';

const NAV_ITEMS = [
  { key: 'nav.quiz', icon: 'compass', href: '#/quiz?mode=quick', match: '/quiz' },
  { key: 'nav.catalog', icon: 'bookOpen', href: '#/catalog', match: '/catalog' },
  { key: 'nav.compare', icon: 'compare', href: '#/compare', match: '/compare' },
  { key: 'nav.history', icon: 'clock', href: '#/history', match: '/history' },
  { key: 'nav.methodology', icon: 'feather', href: '#/methodology', match: '/methodology' },
];

let drawerOpen = false;

function closeDrawer() {
  drawerOpen = false;
  const existing = document.getElementById('mobile-drawer-overlay');
  if (existing) existing.remove();
  document.body.style.overflow = '';
}

function openDrawer(currentPath) {
  closeDrawer();
  drawerOpen = true;

  const overlay = document.createElement('div');
  overlay.id = 'mobile-drawer-overlay';
  overlay.className = 'mobile-drawer';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', t('nav.menu'));

  const panel = document.createElement('nav');
  panel.className = 'mobile-drawer-panel';

  for (const item of NAV_ITEMS) {
    const a = document.createElement('a');
    a.href = item.href;
    a.className = 'mobile-nav-link';
    if (currentPath.startsWith(item.match)) a.classList.add('is-active');
    const left = document.createElement('span');
    left.style.display = 'inline-flex';
    left.style.alignItems = 'center';
    left.style.gap = '10px';
    left.append(createIcon(item.icon, 16), document.createTextNode(t(item.key)));
    a.append(left, createIcon('arrowRight', 14));
    a.addEventListener('click', closeDrawer);
    panel.appendChild(a);
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeDrawer();
  });

  const onKey = (e) => {
    if (e.key === 'Escape' && drawerOpen) {
      closeDrawer();
      document.removeEventListener('keydown', onKey);
    }
  };
  document.addEventListener('keydown', onKey);

  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
}

export function renderHeader(currentPath = '/') {
  closeDrawer();
  const root = document.getElementById('site-header');
  if (!root) return;

  root.innerHTML = '';
  const header = document.createElement('header');
  header.className = 'site-header';

  const inner = document.createElement('div');
  inner.className = 'header-inner';

  const brand = document.createElement('a');
  brand.href = '#/';
  brand.className = 'brand-link';
  const dot = document.createElement('span');
  dot.className = 'brand-mark-dot';
  const brandText = document.createElement('span');
  brandText.textContent = 'Orthogonal';
  brand.append(dot, brandText);

  const nav = document.createElement('nav');
  nav.className = 'header-nav';
  nav.setAttribute('aria-label', 'Navegação principal');

  for (const item of NAV_ITEMS) {
    const a = document.createElement('a');
    a.href = item.href;
    a.className = 'nav-link';
    if (currentPath.startsWith(item.match)) a.classList.add('is-active');
    a.append(createIcon(item.icon, 14), document.createTextNode(t(item.key)));
    nav.appendChild(a);
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.setAttribute('aria-label', t('nav.menu'));
  toggle.appendChild(createIcon('menu', 20));
  toggle.addEventListener('click', () => {
    if (drawerOpen) closeDrawer();
    else openDrawer(currentPath);
  });

  inner.append(brand, nav, toggle);
  header.appendChild(inner);
  root.appendChild(header);
}

export function renderFooter() {
  const root = document.getElementById('site-footer');
  if (!root) return;
  root.innerHTML = '';

  const inner = document.createElement('div');
  inner.className = 'footer-inner';

  const meta = document.createElement('div');
  meta.className = 'footer-meta';
  const line1 = document.createElement('div');
  line1.textContent = t('footer.tagline');
  const line2 = document.createElement('div');
  line2.textContent = t('footer.privacy');
  meta.append(line1, line2);

  const links = document.createElement('div');
  links.className = 'footer-links';
  [
    { href: '#/methodology', label: t('footer.methodology') },
    { href: '#/catalog', label: t('footer.catalog') },
    { href: '#/history', label: t('footer.history') },
  ].forEach(({ href, label }) => {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    links.appendChild(a);
  });

  inner.append(meta, links);
  root.appendChild(inner);
}
