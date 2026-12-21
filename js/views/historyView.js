/**
 * Local History View (#/history)
 * Allows opening, renaming, deleting, selecting 2 entries to compare, and clearing all.
 */

import { getHistory, renameHistoryEntry, deleteHistoryEntry, clearHistory } from '../state.js';
import { formatDate } from '../i18n.js';
import { showToast } from '../components/toast.js';
import { createIcon } from '../components/icons.js';

export function renderHistoryView(container, ctx) {
  const { i18n, t, navigate } = ctx;
  const selectedIds = new Set();
  let confirmingClear = false;
  let editingId = null;

  const root = document.createElement('div');
  root.className = 'container';
  container.appendChild(root);

  const render = () => {
    root.innerHTML = '';
    const entries = getHistory();

    const head = document.createElement('div');
    head.className = 'editorial-page-header editorial-page-header-solo';
    const headText = document.createElement('div');
    const badge = document.createElement('span');
    badge.className = 'index-badge';
    badge.textContent = 'Salvos no navegador';
    const h1 = document.createElement('h1');
    h1.className = 'editorial-page-title';
    h1.textContent = t('history.title');
    const sub = document.createElement('p');
    sub.className = 'editorial-page-subtitle';
    sub.textContent = t('history.subtitle');
    headText.append(badge, h1, sub);
    head.appendChild(headText);
    root.appendChild(head);

    if (!entries.length) {
      const pad = document.createElement('div');
      pad.className = 'container-padded';
      const empty = document.createElement('div');
      empty.className = 'empty-state corner-brackets';
      const h2 = document.createElement('h2');
      h2.textContent = t('history.emptyTitle');
      const p = document.createElement('p');
      p.textContent = t('history.emptyBody');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = t('actions.startQuick');
      btn.addEventListener('click', () => navigate('#/quiz?mode=quick'));
      empty.append(h2, p, btn);
      pad.appendChild(empty);
      root.appendChild(pad);
      return;
    }

    // Toolbar
    const bar = document.createElement('div');
    bar.className = 'action-bar';
    bar.style.justifyContent = 'space-between';
    bar.style.alignItems = 'center';

    const leftBar = document.createElement('div');
    leftBar.style.display = 'flex';
    leftBar.style.flexWrap = 'wrap';
    leftBar.style.alignItems = 'center';
    leftBar.style.gap = '10px';

    if (entries.length >= 2) {
      const cmpBtn = document.createElement('button');
      cmpBtn.type = 'button';
      cmpBtn.className = 'btn btn-primary btn-sm';
      cmpBtn.disabled = selectedIds.size !== 2;
      cmpBtn.append(createIcon('compare', 14), document.createTextNode(t('actions.compareSelected')));
      cmpBtn.addEventListener('click', () => {
        const pair = entries.filter((e) => selectedIds.has(e.id));
        if (pair.length !== 2) return;
        const qs = new URLSearchParams({ a: pair[0].token, b: pair[1].token });
        if (pair[0].label) qs.set('na', pair[0].label);
        if (pair[1].label) qs.set('nb', pair[1].label);
        navigate(`#/compare?${qs.toString()}`);
      });

      const hint = document.createElement('span');
      hint.className = 'dim-code';
      hint.textContent = t('history.selectedHint', { count: selectedIds.size });
      leftBar.append(cmpBtn, hint);
    }

    const rightBar = document.createElement('div');
    rightBar.style.display = 'flex';
    rightBar.style.gap = '8px';

    if (confirmingClear) {
      const confBtn = document.createElement('button');
      confBtn.type = 'button';
      confBtn.className = 'btn btn-danger btn-sm';
      confBtn.textContent = t('actions.confirm');
      confBtn.addEventListener('click', () => {
        clearHistory();
        selectedIds.clear();
        confirmingClear = false;
        showToast(t('toasts.historyCleared'), 'info');
        render();
      });
      const cancBtn = document.createElement('button');
      cancBtn.type = 'button';
      cancBtn.className = 'btn btn-ghost btn-sm';
      cancBtn.textContent = t('actions.cancel');
      cancBtn.addEventListener('click', () => {
        confirmingClear = false;
        render();
      });
      rightBar.append(confBtn, cancBtn);
    } else {
      const clrBtn = document.createElement('button');
      clrBtn.type = 'button';
      clrBtn.className = 'btn btn-danger btn-sm';
      clrBtn.append(createIcon('trash', 13), document.createTextNode(t('actions.clearHistory')));
      clrBtn.addEventListener('click', () => {
        confirmingClear = true;
        render();
      });
      rightBar.appendChild(clrBtn);
    }

    bar.append(leftBar, rightBar);
    root.appendChild(bar);

    const body = document.createElement('div');
    body.className = 'section-body';
    const list = document.createElement('div');
    list.className = 'history-list';

    entries.forEach((entry) => {
      const item = document.createElement('div');
      item.className = `history-item ${selectedIds.has(entry.id) ? 'is-selected' : ''}`;

      const archName = i18n.archetypes[entry.archetypeSlug]?.name || entry.archetypeSlug;
      const careerTitle = i18n.careers[entry.topCareerSlug]?.title || entry.topCareerSlug;
      const dateStr = formatDate(entry.createdAt);

      // Checkbox for comparing 2 items
      if (entries.length >= 2) {
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = selectedIds.has(entry.id);
        chk.disabled = !chk.checked && selectedIds.size >= 2;
        chk.style.width = '18px';
        chk.style.height = '18px';
        chk.style.accentColor = 'var(--accent-primary)';
        chk.setAttribute('aria-label', entry.label || archName);
        chk.addEventListener('change', () => {
          if (chk.checked) selectedIds.add(entry.id);
          else selectedIds.delete(entry.id);
          render();
        });
        item.appendChild(chk);
      }

      const main = document.createElement('div');
      main.className = 'history-item-main';

      if (editingId === entry.id) {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.gap = '8px';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.maxLength = 30;
        inp.className = 'input-field';
        inp.value = entry.label || '';
        inp.placeholder = t('history.defaultLabel', { date: dateStr });
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-primary btn-sm';
        saveBtn.textContent = t('actions.save');
        const cancBtn = document.createElement('button');
        cancBtn.type = 'button';
        cancBtn.className = 'btn btn-ghost btn-sm';
        cancBtn.textContent = t('actions.cancel');

        const doSave = () => {
          renameHistoryEntry(entry.id, inp.value);
          editingId = null;
          showToast(t('toasts.historyRenamed'), 'success');
          render();
        };
        saveBtn.addEventListener('click', doSave);
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') doSave();
          if (e.key === 'Escape') { editingId = null; render(); }
        });
        cancBtn.addEventListener('click', () => { editingId = null; render(); });
        row.append(inp, saveBtn, cancBtn);
        main.appendChild(row);
        window.setTimeout(() => inp.focus(), 0);
      } else {
        const lRow = document.createElement('div');
        lRow.className = 'history-label-row';
        const title = document.createElement('span');
        title.className = 'history-label-title';
        title.textContent = entry.label || archName;
        const mTag = document.createElement('span');
        mTag.className = 'tag';
        mTag.textContent = entry.mode === 'full' ? '60' : '36';
        lRow.append(title, mTag);

        const meta = document.createElement('div');
        meta.className = 'history-meta';
        meta.textContent = `${dateStr} · ${archName} · ${careerTitle}`;
        main.append(lRow, meta);
      }

      const acts = document.createElement('div');
      acts.className = 'history-actions';

      const openBtn = document.createElement('a');
      openBtn.href = `#/result?v=${encodeURIComponent(entry.token)}&m=${entry.mode}`;
      openBtn.className = 'btn btn-secondary btn-sm';
      openBtn.textContent = t('actions.open');

      const renBtn = document.createElement('button');
      renBtn.type = 'button';
      renBtn.className = 'btn btn-ghost btn-sm';
      renBtn.setAttribute('aria-label', t('actions.rename'));
      renBtn.appendChild(createIcon('edit', 13));
      renBtn.addEventListener('click', () => {
        editingId = entry.id;
        render();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-sm';
      delBtn.setAttribute('aria-label', t('actions.delete'));
      delBtn.appendChild(createIcon('trash', 13));
      delBtn.addEventListener('click', () => {
        deleteHistoryEntry(entry.id);
        selectedIds.delete(entry.id);
        showToast(t('toasts.historyDeleted'), 'info');
        render();
      });

      acts.append(openBtn, renBtn, delBtn);
      item.append(main, acts);
      list.appendChild(item);
    });

    body.appendChild(list);
    root.appendChild(body);
  };

  render();
  return null;
}
