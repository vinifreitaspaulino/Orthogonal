/**
 * Editorial Quiz View (#/quiz?mode=quick|full)
 * Smooth slide-in question transitions, dimension icons, and paired context modal.
 */

import { buildQuizSequence, computeProfile, flattenScores } from '../core/scoring.js';
import { rankMatches } from '../core/matching.js';
import { computeCompass } from '../core/compass.js';
import { encodeProfile } from '../core/codec.js';
import { getDraft, saveDraft, clearDraft, addHistoryEntry } from '../state.js';
import { openQuestionModal } from '../components/questionModal.js';
import { createIcon, getDimensionIconName } from '../components/icons.js';

export function renderQuizView(container, ctx) {
  const { route, core, i18n, t, navigate } = ctx;
  const rawMode = route.query.get('mode');
  const mode = rawMode === 'full' ? 'full' : 'quick';

  const sequence = buildQuizSequence(core.questions, mode);
  const dimMap = new Map(core.dimensions.map((d) => [d.id, d]));

  const existingDraft = getDraft();
  const answers = existingDraft && existingDraft.mode === mode ? { ...existingDraft.answers } : {};
  let currentIndex = 0;

  if (existingDraft && existingDraft.mode === mode) {
    currentIndex = Math.max(0, Math.min(sequence.length - 1, existingDraft.currentIndex));
  } else {
    saveDraft({ mode, currentIndex: 0, answers });
  }

  let isTransitioning = false;
  let isFinishing = false;
  let advanceTimer = null;

  const shell = document.createElement('div');
  shell.className = 'quiz-shell';
  container.appendChild(shell);

  const finishQuiz = () => {
    if (isFinishing) return;
    isFinishing = true;

    const profile = computeProfile(answers, sequence, core.dimensions, core.careers);
    const compass = computeCompass(profile.normalizedVector);
    const topCareer = rankMatches(profile.normalizedVector, core.careers, { limit: 1 })[0];
    const topArchetype = rankMatches(profile.normalizedVector, core.archetypes, { limit: 1 })[0];
    const token = encodeProfile(flattenScores(profile));

    addHistoryEntry({
      mode,
      token,
      topCareerSlug: topCareer?.slug || '',
      archetypeSlug: topArchetype?.slug || '',
      compass: { x: compass.x, y: compass.y },
    });

    clearDraft();
    navigate(`#/result?v=${encodeURIComponent(token)}&m=${mode}`);
  };

  const openCurrentHelp = () => {
    const q = sequence[currentIndex];
    const qText = i18n.questions[q.id];
    const dimText = i18n.dimensions[q.dimensionId];
    if (!qText) return;
    openQuestionModal({
      questionId: q.id,
      dimensionId: q.dimensionId,
      dimensionName: dimText?.name || q.dimensionId,
      statement: qText.statement,
      help: qText.help,
    });
  };

  const selectValue = (val) => {
    if (isTransitioning || isFinishing) return;
    const q = sequence[currentIndex];
    answers[q.id] = val;
    saveDraft({ mode, currentIndex, answers });

    shell.querySelectorAll('.likert-btn').forEach((btn) => {
      btn.classList.toggle('is-selected', Number(btn.dataset.val) === val);
    });

    isTransitioning = true;
    advanceTimer = window.setTimeout(() => {
      isTransitioning = false;
      if (currentIndex < sequence.length - 1) {
        currentIndex += 1;
        saveDraft({ mode, currentIndex, answers });
        renderStep();
      } else {
        finishQuiz();
      }
    }, 200);
  };

  const renderStep = () => {
    shell.innerHTML = '';
    const q = sequence[currentIndex];
    const qText = i18n.questions[q.id];
    const dim = dimMap.get(q.dimensionId);
    const dimText = i18n.dimensions[q.dimensionId];
    const currentAnswer = Object.prototype.hasOwnProperty.call(answers, q.id) ? Number(answers[q.id]) : null;

    // Top bar
    const topbar = document.createElement('div');
    topbar.className = 'quiz-topbar';

    const counter = document.createElement('div');
    counter.className = 'quiz-counter';
    const padNum = (n) => String(n).padStart(2, '0');
    counter.textContent = `Questão ${padNum(currentIndex + 1)} de ${padNum(sequence.length)}`;

    topbar.append(counter);

    // Segmented progress track
    const progress = document.createElement('div');
    progress.className = 'quiz-progress-track';
    progress.style.gridTemplateColumns = `repeat(${sequence.length}, minmax(0, 1fr))`;
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-valuemin', '1');
    progress.setAttribute('aria-valuemax', String(sequence.length));
    progress.setAttribute('aria-valuenow', String(currentIndex + 1));

    for (let i = 0; i < sequence.length; i++) {
      const seg = document.createElement('span');
      seg.className = 'quiz-progress-seg';
      if (Object.prototype.hasOwnProperty.call(answers, sequence[i].id)) seg.classList.add('is-done');
      if (i === currentIndex) seg.classList.add('is-current');
      progress.appendChild(seg);
    }

    // Question card
    const card = document.createElement('div');
    card.className = 'quiz-card corner-brackets';

    const cardTop = document.createElement('div');
    cardTop.className = 'quiz-card-top';

    const dimTag = document.createElement('span');
    dimTag.className = 'tag tag-accent';
    dimTag.append(
      createIcon(getDimensionIconName(q.dimensionId), 13),
      document.createTextNode(dimText?.shortName || q.dimensionId)
    );

    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'quiz-help-btn';
    helpBtn.append(createIcon('helpCircle', 14), document.createTextNode(t('actions.aboutQuestion')));
    helpBtn.addEventListener('click', openCurrentHelp);

    cardTop.append(dimTag, helpBtn);

    const statementEl = document.createElement('h1');
    statementEl.className = 'quiz-statement';
    statementEl.textContent = qText?.statement || q.id;

    // 5-point Likert Scale
    const scale = document.createElement('div');
    scale.className = 'likert-scale';
    scale.setAttribute('role', 'radiogroup');
    scale.setAttribute('aria-label', qText?.statement || q.id);

    const scaleDefs = t('quiz.scale');
    scaleDefs.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'likert-btn';
      btn.dataset.val = String(opt.value);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(currentAnswer === opt.value));
      if (currentAnswer === opt.value) btn.classList.add('is-selected');

      const keyBadge = document.createElement('span');
      keyBadge.className = 'likert-key';
      keyBadge.textContent = opt.key;

      const labelEl = document.createElement('span');
      labelEl.className = 'likert-label';
      labelEl.textContent = opt.label;

      btn.append(keyBadge, labelEl);
      btn.addEventListener('click', () => selectValue(opt.value));
      scale.appendChild(btn);
    });

    card.append(cardTop, statementEl, scale);

    // Navigation buttons
    const nav = document.createElement('div');
    nav.className = 'quiz-nav';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-ghost btn-sm';
    prevBtn.disabled = currentIndex === 0;
    prevBtn.append(createIcon('arrowLeft', 14), document.createTextNode(t('actions.previous')));
    prevBtn.addEventListener('click', () => {
      if (currentIndex > 0) {
        currentIndex -= 1;
        saveDraft({ mode, currentIndex, answers });
        renderStep();
      }
    });

    const nextBtn = document.createElement('button');
    const isLast = currentIndex === sequence.length - 1;
    nextBtn.type = 'button';
    nextBtn.className = `btn ${isLast ? 'btn-primary' : 'btn-secondary'} btn-sm`;
    nextBtn.disabled = currentAnswer === null;
    nextBtn.append(
      document.createTextNode(isLast ? t('actions.finish') : t('actions.next')),
      createIcon('arrowRight', 14)
    );
    nextBtn.addEventListener('click', () => {
      if (currentAnswer === null) return;
      if (isLast) finishQuiz();
      else {
        currentIndex += 1;
        saveDraft({ mode, currentIndex, answers });
        renderStep();
      }
    });

    nav.append(prevBtn, nextBtn);

    shell.append(topbar, progress, card, nav);
  };

  const onKeyDown = (e) => {
    if (document.getElementById('modal-root')?.children.length > 0) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;

    const keyMap = { '1': -2, '2': -1, '3': 0, '4': 1, '5': 2 };
    if (Object.prototype.hasOwnProperty.call(keyMap, e.key)) {
      e.preventDefault();
      selectValue(keyMap[e.key]);
    } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
      e.preventDefault();
      currentIndex -= 1;
      saveDraft({ mode, currentIndex, answers });
      renderStep();
    } else if (e.key === 'ArrowRight') {
      const q = sequence[currentIndex];
      if (Object.prototype.hasOwnProperty.call(answers, q.id)) {
        e.preventDefault();
        if (currentIndex < sequence.length - 1) {
          currentIndex += 1;
          saveDraft({ mode, currentIndex, answers });
          renderStep();
        } else {
          finishQuiz();
        }
      }
    } else if (e.key === '?') {
      e.preventDefault();
      openCurrentHelp();
    }
  };

  document.addEventListener('keydown', onKeyDown);
  renderStep();

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    if (advanceTimer) window.clearTimeout(advanceTimer);
  };
}
