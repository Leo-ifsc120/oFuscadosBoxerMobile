// PWA Helper Script
// Handles service worker registration, installation prompts, and app lifecycle

class PWAHelper {
  constructor() {
    this.deferredPrompt = null;
    this.isInstalled = false;
    this.swRegistration = null;
    this.init()
  }

  async init() {
    console.log('[PWA] Initializing PWA helper...');
    
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      await this.registerServiceWorker();
    }

    // Check if app is installed
    this.checkIfInstalled();

    // Show install button by default on supported browsers
    this.showInstallPromptByDefault();

    // Listen for beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      console.log('[PWA] Install prompt ready');
      this.showInstallPrompt();
    });

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      console.log('[PWA] App installed successfully');
      this.isInstalled = true;
      this.onAppInstalled();
    });

    // Listen for display mode changes
    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.onAppLaunched();
    }
  }

  async registerServiceWorker() {
    try {
      console.log('[PWA] Registering service worker...');
      this.swRegistration = await navigator.serviceWorker.register(
        '../../service-worker.js',
        { scope: '/oFuscadosBoxerMobile/' }
      );

      console.log('[PWA] Service Worker registered successfully');

      // Check for updates periodically
      setInterval(() => {
        this.checkForUpdates();
      }, 60000); // Check every minute

      // Listen for controller change
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('[PWA] Service Worker controller changed');
        this.showUpdatePrompt();
      });

    } catch (error) {
      console.error('[PWA] Service Worker registration failed:', error);
    }
  }

  async checkForUpdates() {
    if (!this.swRegistration) return;

    try {
      await this.swRegistration.update();
      console.log('[PWA] Checked for updates');
    } catch (error) {
      console.error('[PWA] Update check failed:', error);
    }
  }

  checkIfInstalled() {
    // Check via display mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.isInstalled = true;
      return;
    }

    // Check via user agent (iOS)
    if (window.navigator.standalone === true) {
      this.isInstalled = true;
      return;
    }

    // Check localStorage
    if (localStorage.getItem('pwa-installed') === 'true') {
      this.isInstalled = true;
      return;
    }

    this.isInstalled = false;
  }

  showInstallPrompt() {
    if (!this.deferredPrompt) return;

    // Get existing install button
    let installBtn = document.getElementById('pwa-install-btn');
    
    if (!installBtn) {
      // Create button if doesn't exist
      installBtn = document.createElement('button');
      installBtn.id = 'pwa-install-btn';
      installBtn.className = 'btn btn-light pwa-install-btn';
      installBtn.innerHTML = '📱 Instalar App';
      installBtn.title = 'Instalar aplicativo na tela inicial';
      
      const header = document.querySelector('header .container-fluid');
      if (header) {
        header.appendChild(installBtn);
      }
    }

    // Show the button - use removeAttribute to override inline style
    installBtn.removeAttribute('style');
    installBtn.style.display = 'flex';
    
    // Add click handler only once
    if (!installBtn.hasAttribute('data-listener-added')) {
      installBtn.addEventListener('click', () => this.installApp());
      installBtn.setAttribute('data-listener-added', 'true');
    }
    
    console.log('[PWA] Install button is now visible');
  }

  showInstallPromptByDefault() {
    // Get or create install button
    let installBtn = document.getElementById('pwa-install-btn');
    
    if (!installBtn) {
      // Create button if doesn't exist
      installBtn = document.createElement('button');
      installBtn.id = 'pwa-install-btn';
      installBtn.className = 'btn btn-light pwa-install-btn';
      installBtn.innerHTML = '📱 Instalar App';
      installBtn.title = 'Instalar aplicativo na tela inicial';
      
      const header = document.querySelector('header .container-fluid');
      if (header) {
        header.appendChild(installBtn);
      }
    }

    // Show the button - use removeAttribute to override inline style
    installBtn.removeAttribute('style');
    installBtn.style.display = 'flex';
    
    // Add click handler for default prompt
    if (!installBtn.hasAttribute('data-listener-added')) {
      installBtn.addEventListener('click', () => {
        if (this.deferredPrompt) {
          this.installApp();
        } else {
          console.log('[PWA] No deferred prompt available, but button was clicked');
          // Show browser's native install prompt
          if ('beforeinstallprompt' in window) {
            // Wait a bit for the prompt to be ready
            setTimeout(() => {
              if (this.deferredPrompt) {
                this.installApp();
              } else {
                alert('Por favor, toque no ícone de instalação no navegador (canto superior direito)');
              }
            }, 100);
          }
        }
      });
      installBtn.setAttribute('data-listener-added', 'true');
    }
    
    console.log('[PWA] Install button initialized with default handler');
  }

  async installApp() {
    if (!this.deferredPrompt) return;

    try {
      this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('[PWA] User accepted installation');
        localStorage.setItem('pwa-installed', 'true');
        this.isInstalled = true;
      } else {
        console.log('[PWA] User rejected installation');
      }

      this.deferredPrompt = null;
      this.hideInstallButton();

    } catch (error) {
      console.error('[PWA] Installation failed:', error);
    }
  }

  hideInstallButton() {
    const installBtn = document.getElementById('pwa-install-btn');
    if (installBtn) {
      installBtn.style.display = 'none';
    }
  }

  onAppInstalled() {
    console.log('[PWA] App installed callback');
    this.hideInstallButton();
    
    // Show success message
    const toast = document.createElement('div');
    toast.className = 'pwa-toast';
    toast.innerHTML = '✅ Aplicativo instalado com sucesso!';
    document.body.appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);

    // Track installation
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/track-installation', 'ofuscados-boxer');
    }
  }

  onAppLaunched() {
    console.log('[PWA] App launched in standalone mode');
    localStorage.setItem('pwa-installed', 'true');
    document.body.classList.add('pwa-standalone');
  }

  showUpdatePrompt() {
    const updateContainer = document.getElementById('pwa-update-notification');
    if (updateContainer) {
      updateContainer.style.display = 'flex';
    }
  }

  async updateApp() {
    if (!this.swRegistration) return;

    try {
      await this.swRegistration.update();
      window.location.reload();
    } catch (error) {
      console.error('[PWA] Update failed:', error);
    }
  }

  // Check connectivity
  isOnline() {
    return navigator.onLine;
  }

  // Request notification permission
  async requestNotificationPermission() {
    if (!('Notification' in window)) {
      console.warn('[PWA] Browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }

  // Send notification
  async showNotification(title, options = {}) {
    try {
      const granted = await this.requestNotificationPermission();
      if (!granted) return;

      if (this.swRegistration) {
        await this.swRegistration.showNotification(title, {
          icon: '/src/Main/img/Imagens/icon-192.png',
          badge: '/src/Main/img/Imagens/icon-192.png',
          ...options
        });
      }
    } catch (error) {
      console.error('[PWA] Notification failed:', error);
    }
  }

  // Get app info
  getAppInfo() {
    return {
      isInstalled: this.isInstalled,
      isOnline: this.isOnline(),
      swReady: !!this.swRegistration,
      userAgent: navigator.userAgent
    };
  }
}

// Initialize PWA Helper
const pwaHelper = new PWAHelper();

// Make it globally available
window.pwaHelper = pwaHelper;

// Listen for online/offline events
window.addEventListener('online', () => {
  console.log('[PWA] App is online');
  document.body.classList.remove('offline');
  document.body.classList.add('online');
});

window.addEventListener('offline', () => {
  console.log('[PWA] App is offline');
  document.body.classList.add('offline');
  document.body.classList.remove('online');
});

// Set initial online/offline state
if (navigator.onLine) {
  document.body.classList.add('online');
} else {
  document.body.classList.add('offline');
}

console.log('[PWA] PWA Helper loaded');
