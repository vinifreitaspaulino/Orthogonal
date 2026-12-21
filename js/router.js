/**
 * Hash Router — 100% compatible with GitHub Pages subpaths
 */

export function parseHash(hashStr = window.location.hash) {
  const raw = (hashStr || '#/').replace(/^#/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const cleanPath = path.length > 1 ? path.replace(/\/+$/, '') : '/';
  const segments = cleanPath.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart);
  return { path: cleanPath, segments, query };
}

export function navigate(hashPath) {
  const target = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function createRouter(onRoute) {
  const handle = () => {
    const parsed = parseHash(window.location.hash);
    onRoute(parsed);
  };
  window.addEventListener('hashchange', handle);
  return {
    start() {
      if (!window.location.hash) {
        window.history.replaceState(null, '', '#/');
      }
      handle();
    },
    destroy() {
      window.removeEventListener('hashchange', handle);
    },
  };
}
