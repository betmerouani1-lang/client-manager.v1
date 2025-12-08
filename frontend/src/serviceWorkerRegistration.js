import { Workbox } from 'workbox-window';

export function register(config) {
  if ('serviceWorker' in navigator) {
    const wb = new Workbox(`${process.env.PUBLIC_URL}/service-worker.js`);

    wb.addEventListener('controlling', () => {
      window.location.reload();
    });

    wb.register()
      .then(registration => {
        console.log('Service Worker registered:', registration);

        registration.update();

        if (config && config.onUpdate) {
          config.onUpdate(registration);
        }
      })
      .catch(error => {
        console.error('Service Worker registration failed:', error);
      });
  }
}

export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then(registration => {
        registration.unregister();
      })
      .catch(error => {
        console.error('Service Worker unregistration failed:', error);
      });
  }
}
