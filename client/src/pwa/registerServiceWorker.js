const SERVICE_WORKER_URL = '/sw.js';

export function registerServiceWorker({ enabled = import.meta.env.PROD, nav = navigator } = {}) {
  if (!enabled || !('serviceWorker' in nav)) return;
  window.addEventListener('load', () => {
    nav.serviceWorker.register(SERVICE_WORKER_URL).catch(() => null);
  });
}
