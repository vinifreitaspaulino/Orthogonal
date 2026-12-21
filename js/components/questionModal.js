/**
 * Accessible Brutalist Modal: "Sobre esta pergunta"
 * Features paired objective same-scenario examples, focus trap, Esc and backdrop close.
 */

import { t } from '../i18n.js';
import { createIcon } from './icons.js';

let activeModalCleanup = null;

export function closeQuestionModal() {
  if (typeof activeModalCleanup === 'function') {
    activeModalCleanup();
    activeModalCleanup = null;
  }
}

export function openQuestionModal({ questionId, dimensionId, dimensionName, statement, help }) {
  closeQuestionModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  const previouslyFocused = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'modal-dialog corner-brackets';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'q-modal-title');

  // Header
  const header = document.createElement('div');
  header.className = 'modal-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'modal-title-group';
  const badge = document.createElement('span');
  badge.className = 'index-badge';
  badge.textContent = dimensionName;
  const title = document.createElement('h2');
  title.id = 'q-modal-title';
  title.className = 'modal-title';
  title.textContent = t('quiz.modal.title');
  titleGroup.append(badge, title);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'modal-close';
  closeBtn.setAttribute('aria-label', t('actions.close'));
  closeBtn.appendChild(createIcon('x', 18));

  header.append(titleGroup, closeBtn);

  // Body
  const body = document.createElement('div');
  body.className = 'modal-body';

  const preview = document.createElement('div');
  preview.className = 'modal-statement-preview';
  preview.style.fontFamily = 'var(--font-body)';
  preview.style.fontSize = '0.98rem';
  preview.textContent = `“${statement}”`;
  body.appendChild(preview);

  const makeBlock = (variant, labelText, text, exampleText) => {
    const block = document.createElement('div');
    block.className = `help-block help-block-${variant}`;

    const label = document.createElement('div');
    label.className = 'help-block-label';
    label.textContent = labelText;

    const p = document.createElement('p');
    p.className = 'help-block-text';
    p.textContent = text;

    block.append(label, p);

    if (exampleText) {
      const ex = document.createElement('p');
      ex.className = 'help-example';
      const strong = document.createElement('strong');
      strong.textContent = t('quiz.modal.exampleLabel');
      ex.append(strong, document.createTextNode(exampleText));
      block.appendChild(ex);
    }

    return block;
  };

  body.appendChild(
    makeBlock('agree', t('quiz.modal.agreeTitle'), help.agree, help.exampleAgree)
  );
  body.appendChild(
    makeBlock('disagree', t('quiz.modal.disagreeTitle'), help.disagree, help.exampleDisagree)
  );
  body.appendChild(
    makeBlock('remember', t('quiz.modal.rememberTitle'), help.remember, null)
  );

  // Footer
  const footer = document.createElement('div');
  footer.className = 'modal-footer';
  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.className = 'btn btn-primary btn-sm';
  okBtn.textContent = t('quiz.modal.closeBtn');
  footer.appendChild(okBtn);

  dialog.append(header, body, footer);
  backdrop.appendChild(dialog);
  root.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  const focusables = [closeBtn, okBtn];
  closeBtn.focus();

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cleanup();
    } else if (e.key === 'Tab') {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const cleanup = () => {
    document.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
    document.body.style.overflow = '';
    activeModalCleanup = null;
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus();
    }
  };

  closeBtn.addEventListener('click', cleanup);
  okBtn.addEventListener('click', cleanup);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) cleanup();
  });
  document.addEventListener('keydown', onKeyDown, true);

  activeModalCleanup = cleanup;
}
