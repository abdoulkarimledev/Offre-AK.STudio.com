/* ============================================================
   AL BARKA BUSINESS — SCRIPT.JS
   Store de données (localStorage), rendu du site public,
   panier & commandes, animations cinématiques, routage.
   dashboard.js complète ce fichier pour la partie admin.
   ============================================================ */

/* ---------- 1. STORE (persistance localStorage) ---------- */
const Store = (() => {
  const KEYS = {
    config: 'albarka_config',
    products: 'albarka_products',
    orders: 'albarka_orders',
    media: 'albarka_media'
  };

  const DEFAULT_CONFIG = {
    siteName: "AK.STudio",
    siteSlogan: "L'élégance au quotidien",
    siteLogo: "AK.STudio",
    whatsappNumber: "22787495815",
    email: "abdoulkarimdev2@albarka.com",
    address: "Zinder, Niger",
    adminPassword: "0000",
    primaryColor: "#C9A96E",
    secondaryColor: "#8B2535",
    fontFamily: "Cormorant Garamond",
    theme: "auto",
    heroTitle: "L'art du raffinement",
    heroSubtitle: "Chaque pièce raconte une histoire d'exception",
    aboutText: "Depuis ses débuts, AK.STudio sélectionne avec soin des pièces qui allient héritage et modernité, pour une clientèle qui ne transige pas sur la qualité."
  };

  const DEFAULT_PRODUCTS = [
    { id: "p1001", name: "Boubou Brodé Royal", category: "Tissu", price: 45000, description: "Boubou en bazin riche, broderie artisanale fil d'or, coupe ample pour les grandes occasions.", image: "", stock: 8, featured: true, createdAt: new Date().toISOString() },
    { id: "p1002", name: "Ensemble Model Femme Soie", category: "Model Femme", price: 38000, description: "Ensemble deux pièces en soie naturelle, finitions cousues main, doublure satinée.", image: "", stock: 5, featured: true, createdAt: new Date().toISOString() },
    { id: "p1003", name: "Costume Model Homme Trois Pièces", category: "Model Homme", price: 52000, description: "Costume sur-mesure, laine légère, coupe ajustée, idéal cérémonies et bureau.", image: "", stock: 3, featured: false, createdAt: new Date().toISOString() }
  ];

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function getConfig() {
    return Object.assign({}, DEFAULT_CONFIG, safeParse(localStorage.getItem(KEYS.config), {}));
  }
  function setConfig(cfg) {
    localStorage.setItem(KEYS.config, JSON.stringify(cfg));
  }
  function getProducts() {
    const raw = localStorage.getItem(KEYS.products);
    if (raw === null) { setProducts(DEFAULT_PRODUCTS); return DEFAULT_PRODUCTS.slice(); }
    return safeParse(raw, []);
  }
  function setProducts(list) {
    localStorage.setItem(KEYS.products, JSON.stringify(list));
  }
  function getOrders() {
    return safeParse(localStorage.getItem(KEYS.orders), []);
  }
  function setOrders(list) {
    localStorage.setItem(KEYS.orders, JSON.stringify(list));
  }
  function getMedia() {
    return safeParse(localStorage.getItem(KEYS.media), []);
  }
  function setMedia(list) {
    try {
      localStorage.setItem(KEYS.media, JSON.stringify(list));
      return true;
    } catch (e) {
      return false; // quota dépassé
    }
  }

  function exportAll() {
    return {
      config: getConfig(),
      products: getProducts(),
      orders: getOrders(),
      media: getMedia(),
      exportedAt: new Date().toISOString()
    };
  }
  function importAll(data) {
    if (!data || typeof data !== 'object') throw new Error('Fichier invalide');
    if (data.config) setConfig(data.config);
    if (data.products) setProducts(data.products);
    if (data.orders) setOrders(data.orders);
    if (data.media) setMedia(data.media);
  }

  return {
    KEYS,
    getConfig, setConfig,
    getProducts, setProducts,
    getOrders, setOrders,
    getMedia, setMedia,
    exportAll, importAll,
    generateId: (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  };
})();

/* ---------- 2. UTILITAIRES ---------- */
function formatPrice(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('fr-FR') + ' FCFA';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' toast--error' : '');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 400);
  }, 3200);
}

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------- 3. APPLICATION DE LA CONFIGURATION AU DOM ---------- */
function applyConfigToDOM(cfg) {
  document.documentElement.style.setProperty('--color-primary', cfg.primaryColor || '#C9A96E');
  document.documentElement.style.setProperty('--color-secondary', cfg.secondaryColor || '#8B2535');

  document.getElementById('pageTitle').textContent = `${cfg.siteName} — ${cfg.siteSlogan}`;
  document.getElementById('metaDescription').setAttribute('content', `${cfg.siteName} — ${cfg.siteSlogan}`);
  document.getElementById('ogTitle').setAttribute('content', cfg.siteName);
  document.getElementById('ogDescription').setAttribute('content', cfg.siteSlogan);

  setText('logoText', cfg.siteLogo);
  setText('footerLogo', cfg.siteLogo);
  setText('footerSlogan', cfg.siteSlogan);
  setText('heroSubtitle', cfg.heroSubtitle);
  setText('aboutText', cfg.aboutText);
  setText('contactWhatsappValue', '+' + cfg.whatsappNumber.replace(/^\+/, ''));
  setText('contactEmailValue', cfg.email);
  setText('contactAddressValue', cfg.address);

  const heroTitleEl = document.getElementById('heroTitle');
  if (heroTitleEl && heroTitleEl.dataset.typedText !== cfg.heroTitle) {
    heroTitleEl.dataset.typedText = cfg.heroTitle;
    typeText(heroTitleEl, cfg.heroTitle);
  }

  const wa = document.getElementById('contactWhatsapp');
  if (wa) wa.href = `https://wa.me/${cfg.whatsappNumber.replace(/\D/g, '')}`;
  const heroWa = document.getElementById('heroWhatsapp');
  if (heroWa) heroWa.onclick = () => window.open(`https://wa.me/${cfg.whatsappNumber.replace(/\D/g, '')}`, '_blank');
  const emailLink = document.getElementById('contactEmail');
  if (emailLink) emailLink.href = `mailto:${cfg.email}`;

  document.getElementById('footerYear').textContent = new Date().getFullYear();
}
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/* ---------- 4. THÈME ADAPTATIF (détection boutique / beauty / fashion) ---------- */
const THEME_RULES = [
  { theme: 'beauty', categories: ['parfum', 'cosmétique', 'cosmetique'] },
  { theme: 'fashion', categories: ['chaussure', 'accessoire'] },
  { theme: 'boutique', categories: ['tissu', 'model homme', 'model femme', 'model enfant'] }
];

function detectThemeFromProducts(products) {
  if (!products.length) return 'boutique';
  const counts = { boutique: 0, beauty: 0, fashion: 0 };
  products.forEach(p => {
    const cat = (p.category || '').toLowerCase().trim();
    const rule = THEME_RULES.find(r => r.categories.includes(cat));
    if (rule) counts[rule.theme]++;
  });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return sorted[0][1] > 0 ? sorted[0][0] : 'boutique';
}

function applyTheme(themeChoice, products) {
  const resolved = themeChoice === 'auto' ? detectThemeFromProducts(products) : themeChoice;
  document.body.classList.remove('theme-boutique', 'theme-beauty', 'theme-fashion');
  document.body.classList.add('theme-' + resolved);
  return resolved;
}

const THEME_LABELS = { boutique: 'Boutique de luxe', beauty: 'Beauty Studio', fashion: 'Fashion House' };

/* ---------- 5. RENDU DU CATALOGUE ---------- */
let activeCategory = 'all';

function renderCategoryFilters(products) {
  const wrap = document.getElementById('categoryFilters');
  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
  wrap.querySelectorAll('.chip:not([data-category="all"])').forEach(el => el.remove());
  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.dataset.category = cat;
    btn.setAttribute('role', 'tab');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      updateFilterUI();
      renderProductsGrid();
    });
    wrap.appendChild(btn);
  });
}

function updateFilterUI() {
  document.querySelectorAll('#categoryFilters .chip').forEach(chip => {
    const isActive = chip.dataset.category === activeCategory;
    chip.classList.toggle('is-active', isActive);
    chip.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
}

function renderProductsGrid() {
  const products = Store.getProducts();
  const grid = document.getElementById('productsGrid');
  const emptyMsg = document.getElementById('catalogueEmpty');
  const filtered = activeCategory === 'all' ? products : products.filter(p => p.category === activeCategory);

  grid.innerHTML = '';
  emptyMsg.hidden = filtered.length > 0;

  const template = document.getElementById('productCardTemplate');
  filtered.forEach(product => {
    const node = template.content.cloneNode(true);
    const card = node.querySelector('.product-card');
    const media = node.querySelector('.product-card__media');
    if (product.image) media.style.backgroundImage = `url("${product.image}")`;
    media.setAttribute('aria-label', `Voir ${product.name}`);
    node.querySelector('.product-card__category').textContent = product.category || '';
    node.querySelector('.product-card__name').textContent = product.name;
    node.querySelector('.product-card__price').textContent = formatPrice(product.price);

    media.addEventListener('click', () => openProductModal(product));
    node.querySelector('[data-action="add"]').addEventListener('click', (e) => {
      e.stopPropagation();
      Cart.add(product, 1);
      showToast(`${product.name} ajouté au panier`);
    });

    grid.appendChild(node);
  });

  setupRevealObserver();
}

document.getElementById('categoryFilters')?.querySelector('[data-category="all"]')?.addEventListener('click', () => {
  activeCategory = 'all';
  updateFilterUI();
  renderProductsGrid();
});

/* ---------- 6. MODALE PRODUIT ---------- */
let currentModalProduct = null;
let currentModalQty = 1;

function openProductModal(product) {
  currentModalProduct = product;
  currentModalQty = 1;
  document.getElementById('qtyValue').textContent = '1';
  document.getElementById('productModalCategory').textContent = product.category || '';
  document.getElementById('productModalTitle').textContent = product.name;
  document.getElementById('productModalPrice').textContent = formatPrice(product.price);
  document.getElementById('productModalDesc').textContent = product.description || '';
  const media = document.getElementById('productModalMedia');
  media.style.backgroundImage = product.image ? `url("${product.image}")` : '';
  openOverlay('productModal');
}

document.getElementById('qtyMinus').addEventListener('click', () => {
  currentModalQty = Math.max(1, currentModalQty - 1);
  document.getElementById('qtyValue').textContent = currentModalQty;
});
document.getElementById('qtyPlus').addEventListener('click', () => {
  currentModalQty = currentModalQty + 1;
  document.getElementById('qtyValue').textContent = currentModalQty;
});
document.getElementById('addToCartBtn').addEventListener('click', () => {
  if (!currentModalProduct) return;
  Cart.add(currentModalProduct, currentModalQty);
  showToast(`${currentModalProduct.name} ajouté au panier`);
  closeOverlay('productModal');
});
document.getElementById('orderNowBtn').addEventListener('click', () => {
  if (!currentModalProduct) return;
  Cart.add(currentModalProduct, currentModalQty);
  closeOverlay('productModal');
  openOverlay('cartDrawerOverlay');
  renderCart();
});
document.getElementById('productModalClose').addEventListener('click', () => closeOverlay('productModal'));

/* ---------- 7. PANIER & COMMANDES ---------- */
const Cart = (() => {
  let items = [];

  function add(product, qty) {
    const existing = items.find(i => i.id === product.id);
    if (existing) existing.qty += qty;
    else items.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty });
    renderCart();
    updateCartBadge();
  }
  function remove(id) {
    items = items.filter(i => i.id !== id);
    renderCart();
    updateCartBadge();
  }
  function clear() {
    items = [];
    renderCart();
    updateCartBadge();
  }
  function total() {
    return items.reduce((sum, i) => sum + i.price * i.qty, 0);
  }
  function getItems() { return items.slice(); }

  return { add, remove, clear, total, getItems };
})();

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  const count = Cart.getItems().reduce((s, i) => s + i.qty, 0);
  badge.textContent = count;
  badge.hidden = count === 0;
}

function renderCart() {
  const list = document.getElementById('cartItemsList');
  const items = Cart.getItems();
  list.innerHTML = '';
  if (!items.length) {
    list.innerHTML = '<p class="empty-hint">Votre panier est vide.</p>';
  } else {
    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div class="cart-item__thumb" style="${item.image ? `background-image:url('${item.image}')` : ''}"></div>
        <div class="cart-item__info">
          <p>${escapeHtml(item.name)}</p>
          <span>${item.qty} × ${formatPrice(item.price)}</span>
        </div>
        <button class="cart-item__remove" aria-label="Retirer ${escapeHtml(item.name)}">×</button>
      `;
      row.querySelector('.cart-item__remove').addEventListener('click', () => Cart.remove(item.id));
      list.appendChild(row);
    });
  }
  document.getElementById('cartTotal').textContent = formatPrice(Cart.total());
}

document.getElementById('cartBtn').addEventListener('click', () => {
  renderCart();
  openOverlay('cartDrawerOverlay');
});
document.getElementById('cartDrawerClose').addEventListener('click', () => closeOverlay('cartDrawerOverlay'));
document.getElementById('cartDrawerOverlay').addEventListener('click', (e) => {
  if (e.target.id === 'cartDrawerOverlay') closeOverlay('cartDrawerOverlay');
});

document.getElementById('checkoutForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const items = Cart.getItems();
  if (!items.length) { showToast('Votre panier est vide.', 'error'); return; }

  const name = document.getElementById('checkoutName').value.trim();
  const phone = document.getElementById('checkoutPhone').value.trim();
  const cfg = Store.getConfig();

  const order = {
    id: Store.generateId('o'),
    customerName: name,
    customerPhone: phone,
    items: items,
    total: Cart.total(),
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  const orders = Store.getOrders();
  orders.unshift(order);
  Store.setOrders(orders);

  const lines = items.map(i => `• ${i.name} ×${i.qty} — ${formatPrice(i.price * i.qty)}`).join('\n');
  const message = `Bonjour, je souhaite commander :\n${lines}\n\nTotal : ${formatPrice(order.total)}\nNom : ${name}\nTéléphone : ${phone}`;
  window.open(`https://wa.me/${cfg.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');

  Cart.clear();
  closeOverlay('cartDrawerOverlay');
  showToast('Commande envoyée — merci !');
  document.getElementById('checkoutForm').reset();
  if (typeof renderDashboardIfActive === 'function') renderDashboardIfActive();
});

/* ---------- 8. OVERLAYS GÉNÉRIQUES (modales / drawer) ---------- */
function openOverlay(id) {
  const el = document.getElementById(id);
  el.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeOverlay(id) {
  const el = document.getElementById(id);
  el.hidden = true;
  document.body.style.overflow = '';
}
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeOverlay(overlay.id);
  });
});

/* ---------- 9. AUTHENTIFICATION ADMIN ---------- */
document.getElementById('adminBtn').addEventListener('click', () => openOverlay('loginModal'));
document.getElementById('footerAdminLink').addEventListener('click', () => openOverlay('loginModal'));
document.getElementById('loginModalClose').addEventListener('click', () => closeOverlay('loginModal'));

document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const pwd = document.getElementById('loginPassword').value;
  const cfg = Store.getConfig();
  const errorEl = document.getElementById('loginError');
  if (pwd === cfg.adminPassword) {
    sessionStorage.setItem('albarka_admin_session', '1');
    closeOverlay('loginModal');
    document.getElementById('loginForm').reset();
    errorEl.hidden = true;
    goToDashboard();
  } else {
    errorEl.hidden = false;
  }
});

function isAdminAuthenticated() {
  return sessionStorage.getItem('albarka_admin_session') === '1';
}

/* ---------- 10. ROUTAGE (home / dashboard) ---------- */
function goToDashboard() {
  if (!isAdminAuthenticated()) { openOverlay('loginModal'); return; }
  document.getElementById('page-home').hidden = true;
  document.getElementById('page-dashboard').hidden = false;
  document.body.classList.add('is-dashboard');
  window.scrollTo(0, 0);
  if (typeof initDashboard === 'function') initDashboard();
  history.replaceState(null, '', '#dashboard');
}
function goToHome() {
  document.getElementById('page-dashboard').hidden = true;
  document.getElementById('page-home').hidden = false;
  document.body.classList.remove('is-dashboard');
  history.replaceState(null, '', '#home');
}
document.getElementById('backToSiteBtn')?.addEventListener('click', goToHome);
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  sessionStorage.removeItem('albarka_admin_session');
  goToHome();
});

if (location.hash === '#dashboard' && isAdminAuthenticated()) {
  // sera déclenché après init complet plus bas
}

/* ---------- 11. NAVIGATION / SCROLL ---------- */
document.querySelectorAll('[data-scroll]').forEach(el => {
  el.addEventListener('click', (e) => {
    const targetId = el.dataset.scroll;
    const target = document.getElementById(targetId);
    if (!target) return;
    if (document.getElementById('page-home').hidden) goToHome();
    setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    closeMobileNav();
  });
});

const hamburgerBtn = document.getElementById('hamburgerBtn');
const mobileNav = document.getElementById('mobileNav');
hamburgerBtn.addEventListener('click', () => {
  const isOpen = !mobileNav.hidden;
  mobileNav.hidden = isOpen;
  hamburgerBtn.setAttribute('aria-expanded', String(!isOpen));
  hamburgerBtn.classList.toggle('is-active', !isOpen);
});
function closeMobileNav() {
  mobileNav.hidden = true;
  hamburgerBtn.setAttribute('aria-expanded', 'false');
}

window.addEventListener('scroll', debounce(() => {
  document.getElementById('siteHeader').classList.toggle('is-scrolled', window.scrollY > 30);
}, 10));

/* ---------- 12. ANIMATIONS : REVEAL (IntersectionObserver) ---------- */
let revealObserver = null;
function setupRevealObserver() {
  if (revealObserver) revealObserver.disconnect();
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.transitionDelay = `${Math.random() * 0.25}s`;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

/* ---------- 13. ANIMATIONS : PARALLAX ---------- */
let parallaxTicking = false;
window.addEventListener('scroll', () => {
  if (parallaxTicking) return;
  parallaxTicking = true;
  requestAnimationFrame(() => {
    const scrolled = window.pageYOffset;
    document.querySelectorAll('.parallax').forEach(el => {
      const speed = parseFloat(el.dataset.speed || '0.3');
      el.style.transform = `translateY(${scrolled * speed}px)`;
    });
    parallaxTicking = false;
  });
});

/* ---------- 14. ANIMATIONS : TEXTE TAPÉ ---------- */
function typeText(element, text, speed = 38) {
  let index = 0;
  element.textContent = '';
  element.classList.remove('typing-done');
  const interval = setInterval(() => {
    element.textContent += text[index];
    index++;
    if (index >= text.length) {
      clearInterval(interval);
      element.classList.add('typing-done');
    }
  }, speed);
}

/* ---------- 15. LOOKBOOK (médias publicitaires côté site) ---------- */
function renderLookbook() {
  const media = Store.getMedia();
  const grid = document.getElementById('lookbookGrid');
  const emptyMsg = document.getElementById('lookbookEmpty');
  const ads = media.filter(m => m.purpose !== 'product').slice(0, 8);

  if (!ads.length) { emptyMsg.hidden = false; grid.querySelectorAll('.lookbook-item').forEach(n => n.remove()); return; }
  emptyMsg.hidden = true;
  grid.querySelectorAll('.lookbook-item').forEach(n => n.remove());

  ads.forEach(item => {
    const el = document.createElement('div');
    el.className = 'lookbook-item reveal reveal--scale';
    if (item.type === 'video') {
      el.innerHTML = `<video src="${item.data}" muted loop playsinline autoplay></video>`;
    } else {
      el.innerHTML = `<img src="${item.data}" alt="${escapeHtml(item.name || 'Visuel de la maison')}" loading="lazy">`;
    }
    grid.appendChild(el);
  });
  setupRevealObserver();
}

/* ---------- 16. INITIALISATION GLOBALE ---------- */
function refreshPublicSite() {
  const cfg = Store.getConfig();
  const products = Store.getProducts();
  applyConfigToDOM(cfg);
  applyTheme(cfg.theme || 'auto', products);
  renderCategoryFilters(products);
  updateFilterUI();
  renderProductsGrid();
  renderLookbook();
  updateCartBadge();
}

document.addEventListener('DOMContentLoaded', () => {
  refreshPublicSite();
  setupRevealObserver();

  // Loader : disparaît une fois le contenu prêt
  setTimeout(() => {
    document.getElementById('loader').classList.add('is-hidden');
  }, 900);

  if (location.hash === '#dashboard' && isAdminAuthenticated()) {
    goToDashboard();
  }
});
