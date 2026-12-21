/**
 * Orthogonal — Application Bootstrap (Editorial Edition)
 */

import { loadCoreData, loadLocale, t, getCoreData, getLocaleData } from './i18n.js';
import { createRouter, navigate } from './router.js';
import { getPrefs, setStorageErrorHandler } from './state.js';
import { renderHeader, renderFooter } from './components/header.js';
import { showToast } from './components/toast.js';
import { renderHomeView } from './views/homeView.js';
import { renderQuizView } from './views/quizView.js';
import { renderResultView } from './views/resultView.js';
import { renderCompareView } from './views/compareView.js';
import { renderCatalogView } from './views/catalogView.js';
import { renderHistoryView } from './views/historyView.js';
import { renderMethodologyView } from './views/methodologyView.js';

export const APP_VERSION = '3.1.0';

let activeCleanup = null;
let revealObserver = null;

function initScrollReveals(root) {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  const nodes = root.querySelectorAll('.reveal');
  if (!nodes.length) return;

  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver?.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  nodes.forEach((n) => revealObserver.observe(n));
}

function setRouteContent(route) {
  const main = document.getElementById('main-content');
  if (!main) return;

  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  renderHeader(route.path);
  renderFooter();

  const ctx = {
    route,
    core: getCoreData(),
    i18n: getLocaleData(),
    appVersion: APP_VERSION,
    navigate,
    t,
  };

  const head = route.segments[0] || '';
  main.innerHTML = '';

  const stage = document.createElement('div');
  stage.className = 'route-enter';
  main.appendChild(stage);

  switch (head) {
    case '':
      activeCleanup = renderHomeView(stage, ctx);
      document.title = t('meta.homeTitle');
      break;
    case 'quiz':
      activeCleanup = renderQuizView(stage, ctx);
      document.title = t('meta.quizTitle');
      break;
    case 'result':
      activeCleanup = renderResultView(stage, ctx);
      document.title = t('meta.resultTitle');
      break;
    case 'compare':
      activeCleanup = renderCompareView(stage, ctx);
      document.title = t('meta.compareTitle');
      break;
    case 'catalog':
      activeCleanup = renderCatalogView(stage, ctx);
      document.title = t('meta.catalogTitle');
      break;
    case 'history':
      activeCleanup = renderHistoryView(stage, ctx);
      document.title = t('meta.historyTitle');
      break;
    case 'methodology':
      activeCleanup = renderMethodologyView(stage, ctx);
      document.title = t('meta.methodologyTitle');
      break;
    default: {
      const box = document.createElement('div');
      box.className = 'container container-padded';
      const empty = document.createElement('div');
      empty.className = 'empty-state corner-brackets';
      const badge = document.createElement('span');
      badge.className = 'index-badge';
      badge.textContent = 'ERR // 404';
      const h2 = document.createElement('h2');
      h2.textContent = t('errors.notFoundTitle');
      const p = document.createElement('p');
      p.textContent = t('errors.notFoundBody');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = t('actions.backHome');
      btn.addEventListener('click', () => navigate('#/'));
      empty.append(badge, h2, p, btn);
      box.appendChild(empty);
      stage.appendChild(box);
      document.title = t('meta.homeTitle');
      break;
    }
  }

  initScrollReveals(stage);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderFatalError(err) {
  const main = document.getElementById('main-content');
  if (!main) return;
  main.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'container container-padded';
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  const badge = document.createElement('span');
  badge.className = 'index-badge';
  badge.textContent = 'ERR // BOOTSTRAP';
  const h2 = document.createElement('h2');
  h2.textContent = 'Falha ao carregar os dados locais';
  const p = document.createElement('p');
  p.textContent = 'Verifique se a página está sendo servida por HTTP (não file://).';
  const details = document.createElement('p');
  details.className = 'font-mono';
  details.style.fontSize = '0.75rem';
  details.textContent = err?.message || String(err);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-primary';
  btn.textContent = 'Recarregar página';
  btn.addEventListener('click', () => window.location.reload());
  empty.append(badge, h2, p, details, btn);
  box.appendChild(empty);
  main.appendChild(box);
}

async function bootstrap() {
  try {
    const prefs = getPrefs();
    setStorageErrorHandler(() => {
      showToast(t('toasts.storageUnavailable'), 'amber');
    });
    await Promise.all([
      loadCoreData(APP_VERSION),
      loadLocale(prefs.locale || 'pt-BR', APP_VERSION),
    ]);

    const router = createRouter(setRouteContent);
    router.start();
  } catch (err) {
    console.error('[Orthogonal] Bootstrap failed:', err);
    renderFatalError(err);
  }
}

bootstrap();
