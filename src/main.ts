// Defer bootstrap until the federation share scope is initialized.
import('./host').catch(() => {
  document.querySelector('lab-root')!.textContent = 'Unable to load the host. Please refresh.';
});
