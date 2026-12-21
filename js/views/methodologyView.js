/**
 * Editorial Scientific Methodology View (#/methodology)
 */

import { createIcon, createEditorialDivider } from '../components/icons.js';

export function renderMethodologyView(container, ctx) {
  const { i18n, t, navigate } = ctx;
  const meth = i18n.methodology;

  const root = document.createElement('div');
  root.className = 'container';

  const head = document.createElement('div');
  head.className = 'editorial-page-header';
  const headText = document.createElement('div');
  const badge = document.createElement('span');
  badge.className = 'index-badge';
  badge.textContent = 'Base científica';
  const h1 = document.createElement('h1');
  h1.className = 'editorial-page-title';
  h1.textContent = t('methodology.title');
  const sub = document.createElement('p');
  sub.className = 'editorial-page-subtitle';
  sub.textContent = t('methodology.subtitle');
  headText.append(badge, h1, sub);

  const headArt = document.createElement('div');
  headArt.className = 'editorial-banner-art';
  const art = document.createElement('img');
  art.src = './assets/editorial-methodology.jpg';
  art.alt = 'Ilustração editorial de planos ortogonais, curva de distribuição e compasso';
  art.className = 'editorial-spot-img';
  headArt.appendChild(art);

  head.append(headText, headArt);
  root.appendChild(head);

  meth.sections.forEach((sec) => {
    const band = document.createElement('section');
    band.className = 'section-band reveal';

    const prose = document.createElement('div');
    prose.className = 'method-prose';

    const sb = document.createElement('span');
    sb.className = 'index-badge';
    sb.textContent = sec.badge;
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = sec.title;
    prose.append(sb, h2);

    sec.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      prose.appendChild(p);
    });

    if (sec.formulas?.length) {
      const fBox = document.createElement('pre');
      fBox.className = 'formula-box';
      fBox.textContent = sec.formulas.join('\n');
      prose.appendChild(fBox);
    }

    band.appendChild(prose);
    root.appendChild(band);
  });

  // References
  const refBand = document.createElement('section');
  refBand.className = 'section-band reveal';
  refBand.style.borderBottom = 'none';
  const rb = document.createElement('span');
  rb.className = 'index-badge';
  rb.textContent = 'Referências';
  const rh2 = document.createElement('h2');
  rh2.className = 'section-title';
  rh2.style.margin = '8px 0 18px';
  rh2.textContent = 'Fontes e taxonomias';
  const ul = document.createElement('ul');
  ul.className = 'detail-list';
  meth.references.forEach((ref) => {
    const li = document.createElement('li');
    li.textContent = ref;
    ul.appendChild(li);
  });

  const cta = document.createElement('div');
  cta.style.marginTop = '32px';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-primary';
  btn.append(document.createTextNode(t('actions.startQuick')), createIcon('arrowRight', 15));
  btn.addEventListener('click', () => navigate('#/quiz?mode=quick'));
  cta.appendChild(btn);

  refBand.append(rb, rh2, ul, cta);
  root.appendChild(refBand);

  container.appendChild(root);
  return null;
}
