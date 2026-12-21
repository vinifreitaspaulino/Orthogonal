/**
 * Toast Feedback Component
 */

export function showToast(message, variant = 'info', durationMs = 3400) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${variant}`;
  toast.textContent = message;
  root.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 180ms ease';
    window.setTimeout(() => toast.remove(), 200);
  }, durationMs);
}
