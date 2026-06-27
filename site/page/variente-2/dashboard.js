/* ============================================================
   AL BARKA BUSINESS — DASHBOARD.JS
   Logique du tableau de bord administrateur.
   Dépend des fonctions/objets définis dans script.js (Store, Cart,
   showToast, formatPrice, escapeHtml, fileToBase64, applyTheme,
   THEME_LABELS, refreshPublicSite, setupRevealObserver...).
   ============================================================ */

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;   // 5 Mo
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;  // 50 Mo

let dashboardInitialized = false;
let editingProductImage = '';

/* ---------- 1. INITIALISATION DU TABLEAU DE BORD ---------- */
function initDashboard() {
  if (!dashboardInitialized) {
    bindDashboardNav();
    bindConfigForm();
    bindProductForm();
    bindMediaUpload();
    bindThemeTab();
    bindExportImport();
    bindOrdersActions();
    dashboardInitialized = true;
  }
  renderStats();
  fillConfigForm();
  renderProductsList();
  renderOrdersList();
  renderMediaGrids();
  renderThemeTab();
  setupRevealObserver();
}

function renderDashboardIfActive() {
  if (!document.getElementById('page-dashboard').hidden) initDashboard();
}

/* ---------- 2. NAVIGATION ENTRE ONGLETS ---------- */
function bindDashboardNav() {
  const links = document.querySelectorAll('.dash__nav-link');
  const panels = document.querySelectorAll('.dash__panel');
  const titleEl = document.getElementById('dashTabTitle');
  const titles = {
    stats: 'Tableau de bord', config: 'Configuration du site', products: 'Gestion des produits',
    orders: 'Commandes', media: 'Médiathèque', theme: 'Personnalisation'
  };

  links.forEach(link => {
    link.addEventListener('click', () => {
      links.forEach(l => l.classList.remove('is-active'));
      panels.forEach(p => p.classList.remove('is-active'));
      link.classList.add('is-active');
      document.querySelector(`.dash__panel[data-panel="${link.dataset.tab}"]`).classList.add('is-active');
      titleEl.textContent = titles[link.dataset.tab] || '';
      document.querySelector('.dash__sidebar')?.classList.remove('is-open');
      setupRevealObserver();
    });
  });

  document.getElementById('dashMenuBtn')?.addEventListener('click', () => {
    document.querySelector('.dash__sidebar').classList.toggle('is-open');
  });
}

/* ---------- 3. STATISTIQUES ---------- */
function renderStats() {
  const products = Store.getProducts();
  const orders = Store.getOrders();
  const pending = orders.filter(o => o.status === 'pending');
  const delivered = orders.filter(o => o.status === 'delivered');

  document.getElementById('statProducts').textContent = products.length;
  document.getElementById('statOrders').textContent = orders.length;
  document.getElementById('statPending').textContent = pending.length;
  document.getElementById('statDelivered').textContent = delivered.length;

  const recentList = document.getElementById('recentOrdersList');
  recentList.innerHTML = '';
  if (!orders.length) {
    recentList.innerHTML = '<p class="empty-hint">Aucune commande pour le moment.</p>';
  } else {
    orders.slice(0, 5).forEach(order => {
      const row = document.createElement('div');
      row.className = 'list-row';
      row.innerHTML = `
        <div class="list-row__main">
          <strong>${escapeHtml(order.customerName)}</strong>
          <span>${formatPrice(order.total)} · ${new Date(order.createdAt).toLocaleDateString('fr-FR')}</span>
        </div>
        <span class="badge badge--${order.status === 'delivered' ? 'delivered' : 'pending'}">${order.status === 'delivered' ? 'Livrée' : 'En attente'}</span>
      `;
      recentList.appendChild(row);
    });
  }
}

/* ---------- 4. CONFIGURATION DU SITE ---------- */
function fillConfigForm() {
  const cfg = Store.getConfig();
  document.getElementById('cfgSiteName').value = cfg.siteName || '';
  document.getElementById('cfgSiteSlogan').value = cfg.siteSlogan || '';
  document.getElementById('cfgSiteLogo').value = cfg.siteLogo || '';
  document.getElementById('cfgWhatsapp').value = cfg.whatsappNumber || '';
  document.getElementById('cfgEmail').value = cfg.email || '';
  document.getElementById('cfgAddress').value = cfg.address || '';
  document.getElementById('cfgPrimaryColor').value = cfg.primaryColor || '#C9A96E';
  document.getElementById('cfgSecondaryColor').value = cfg.secondaryColor || '#8B2535';
  document.getElementById('cfgHeroTitle').value = cfg.heroTitle || '';
  document.getElementById('cfgHeroSubtitle').value = cfg.heroSubtitle || '';
  document.getElementById('cfgAboutText').value = cfg.aboutText || '';
}

function bindConfigForm() {
  document.getElementById('configForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const cfg = Store.getConfig();

    cfg.siteName = document.getElementById('cfgSiteName').value.trim() || cfg.siteName;
    cfg.siteSlogan = document.getElementById('cfgSiteSlogan').value.trim();
    cfg.siteLogo = document.getElementById('cfgSiteLogo').value.trim() || cfg.siteLogo;
    cfg.whatsappNumber = document.getElementById('cfgWhatsapp').value.trim().replace(/\D/g, '');
    cfg.email = document.getElementById('cfgEmail').value.trim();
    cfg.address = document.getElementById('cfgAddress').value.trim();
    cfg.primaryColor = document.getElementById('cfgPrimaryColor').value;
    cfg.secondaryColor = document.getElementById('cfgSecondaryColor').value;
    cfg.heroTitle = document.getElementById('cfgHeroTitle').value.trim() || cfg.heroTitle;
    cfg.heroSubtitle = document.getElementById('cfgHeroSubtitle').value.trim();
    cfg.aboutText = document.getElementById('cfgAboutText').value.trim();

    const newPwd = document.getElementById('cfgNewPassword').value;
    if (newPwd.trim()) {
      if (newPwd.trim().length < 4) {
        showToast('Le mot de passe doit contenir au moins 4 caractères.', 'error');
        return;
      }
      cfg.adminPassword = newPwd.trim();
    }

    Store.setConfig(cfg);
    document.getElementById('cfgNewPassword').value = '';
    refreshPublicSite();

    const hint = document.getElementById('configSaveHint');
    hint.textContent = 'Modifications enregistrées ✓';
    hint.classList.add('is-visible');
    setTimeout(() => hint.classList.remove('is-visible'), 2400);
    showToast('Configuration mise à jour');
  });
}

/* ---------- 5. PRODUITS (CRUD) ---------- */
function bindProductForm() {
  const dropzone = document.getElementById('productDropzone');
  const input = document.getElementById('prodImageInput');
  const preview = document.getElementById('prodImagePreview');

  dropzone.addEventListener('click', () => input.click());
  dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  setupDropzoneEvents(dropzone, async (file) => {
    if (!file.type.startsWith('image/')) { showToast('Veuillez choisir une image.', 'error'); return; }
    if (file.size > MAX_IMAGE_SIZE) { showToast('Image trop lourde (5 Mo max).', 'error'); return; }
    const base64 = await fileToBase64(file);
    editingProductImage = base64;
    preview.src = base64;
    preview.hidden = false;
  });
  input.addEventListener('change', async () => {
    if (input.files[0]) {
      const file = input.files[0];
      if (file.size > MAX_IMAGE_SIZE) { showToast('Image trop lourde (5 Mo max).', 'error'); return; }
      editingProductImage = await fileToBase64(file);
      preview.src = editingProductImage;
      preview.hidden = false;
    }
  });

  document.getElementById('productForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const products = Store.getProducts();
    const id = document.getElementById('productId').value;
    const data = {
      name: document.getElementById('prodName').value.trim(),
      category: document.getElementById('prodCategory').value.trim(),
      price: Number(document.getElementById('prodPrice').value) || 0,
      stock: Number(document.getElementById('prodStock').value) || 0,
      description: document.getElementById('prodDescription').value.trim(),
      image: editingProductImage,
      featured: document.getElementById('prodFeatured').checked
    };

    if (id) {
      const idx = products.findIndex(p => p.id === id);
      if (idx > -1) products[idx] = Object.assign({}, products[idx], data);
      showToast('Produit mis à jour');
    } else {
      data.id = Store.generateId('p');
      data.createdAt = new Date().toISOString();
      products.unshift(data);
      showToast('Produit ajouté');
    }

    Store.setProducts(products);
    resetProductForm();
    renderProductsList();
    renderStats();
    refreshPublicSite();
  });

  document.getElementById('productCancelEdit').addEventListener('click', resetProductForm);
}

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.getElementById('prodImagePreview').hidden = true;
  document.getElementById('prodImagePreview').src = '';
  document.getElementById('productFormTitle').textContent = 'Ajouter un produit';
  document.getElementById('productSubmitBtn').textContent = 'Ajouter le produit';
  document.getElementById('productCancelEdit').hidden = true;
  editingProductImage = '';
}

function editProduct(id) {
  const product = Store.getProducts().find(p => p.id === id);
  if (!product) return;
  document.getElementById('productId').value = product.id;
  document.getElementById('prodName').value = product.name;
  document.getElementById('prodCategory').value = product.category;
  document.getElementById('prodPrice').value = product.price;
  document.getElementById('prodStock').value = product.stock || 0;
  document.getElementById('prodDescription').value = product.description || '';
  document.getElementById('prodFeatured').checked = !!product.featured;
  editingProductImage = product.image || '';
  const preview = document.getElementById('prodImagePreview');
  if (product.image) { preview.src = product.image; preview.hidden = false; } else { preview.hidden = true; }

  document.getElementById('productFormTitle').textContent = 'Modifier le produit';
  document.getElementById('productSubmitBtn').textContent = 'Enregistrer les modifications';
  document.getElementById('productCancelEdit').hidden = false;
  document.querySelector('.panel-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function deleteProduct(id) {
  if (!confirm('Supprimer ce produit définitivement ?')) return;
  const products = Store.getProducts().filter(p => p.id !== id);
  Store.setProducts(products);
  renderProductsList();
  renderStats();
  refreshPublicSite();
  showToast('Produit supprimé');
}

function renderProductsList() {
  const products = Store.getProducts();
  const list = document.getElementById('productsList');
  document.getElementById('productCount').textContent = products.length;
  list.innerHTML = '';
  if (!products.length) { list.innerHTML = '<p class="empty-hint">Aucun produit enregistré.</p>'; return; }

  products.forEach(product => {
    const row = document.createElement('div');
    row.className = 'list-row';
    row.innerHTML = `
      <div class="list-row__thumb" style="${product.image ? `background-image:url('${product.image}')` : ''}"></div>
      <div class="list-row__main">
        <strong>${escapeHtml(product.name)}</strong>
        <span>${escapeHtml(product.category)} · ${formatPrice(product.price)} · Stock ${product.stock || 0}</span>
      </div>
      <div class="list-row__actions">
        <button class="icon-action" data-action="edit">Modifier</button>
        <button class="icon-action icon-action--danger" data-action="delete">Supprimer</button>
      </div>
    `;
    row.querySelector('[data-action="edit"]').addEventListener('click', () => editProduct(product.id));
    row.querySelector('[data-action="delete"]').addEventListener('click', () => deleteProduct(product.id));
    list.appendChild(row);
  });
}

/* ---------- 6. COMMANDES ---------- */
function bindOrdersActions() {
  document.getElementById('clearDeliveredBtn').addEventListener('click', () => {
    const orders = Store.getOrders();
    const remaining = orders.filter(o => o.status !== 'delivered');
    if (remaining.length === orders.length) { showToast('Aucune commande livrée à effacer.', 'error'); return; }
    if (!confirm('Effacer toutes les commandes marquées comme livrées ?')) return;
    Store.setOrders(remaining);
    renderOrdersList();
    renderStats();
    showToast('Commandes livrées effacées');
  });
}

function renderOrdersList() {
  const orders = Store.getOrders();
  const list = document.getElementById('ordersList');
  const cfg = Store.getConfig();
  document.getElementById('ordersCount').textContent = orders.length;
  list.innerHTML = '';
  if (!orders.length) { list.innerHTML = '<p class="empty-hint">Aucune commande pour le moment.</p>'; return; }

  orders.forEach(order => {
    const itemsSummary = order.items.map(i => `${i.name} ×${i.qty}`).join(', ');
    const row = document.createElement('div');
    row.className = 'list-row';
    row.innerHTML = `
      <div class="list-row__main">
        <strong>${escapeHtml(order.customerName)} — ${formatPrice(order.total)}</strong>
        <span>${escapeHtml(itemsSummary)}</span>
        <span>${new Date(order.createdAt).toLocaleString('fr-FR')}</span>
      </div>
      <span class="badge badge--${order.status === 'delivered' ? 'delivered' : 'pending'}">${order.status === 'delivered' ? 'Livrée' : 'En attente'}</span>
      <div class="list-row__actions">
        <button class="icon-action" data-action="whatsapp">WhatsApp</button>
        ${order.status !== 'delivered' ? '<button class="icon-action" data-action="deliver">Marquer livrée</button>' : ''}
        <button class="icon-action icon-action--danger" data-action="delete">Supprimer</button>
      </div>
    `;
    row.querySelector('[data-action="whatsapp"]').addEventListener('click', () => {
      window.open(`https://wa.me/${(order.customerPhone || cfg.whatsappNumber).replace(/\D/g, '')}`, '_blank');
    });
    row.querySelector('[data-action="deliver"]')?.addEventListener('click', () => {
      const all = Store.getOrders();
      const idx = all.findIndex(o => o.id === order.id);
      if (idx > -1) { all[idx].status = 'delivered'; Store.setOrders(all); renderOrdersList(); renderStats(); showToast('Commande marquée comme livrée'); }
    });
    row.querySelector('[data-action="delete"]').addEventListener('click', () => {
      if (!confirm('Supprimer cette commande ?')) return;
      Store.setOrders(Store.getOrders().filter(o => o.id !== order.id));
      renderOrdersList();
      renderStats();
    });
    list.appendChild(row);
  });
}

/* ---------- 7. MÉDIATHÈQUE ---------- */
function setupDropzoneEvents(dropzone, onFile) {
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
  });
}

function bindMediaUpload() {
  const dropzone = document.getElementById('mediaDropzone');
  const input = document.getElementById('mediaInput');

  dropzone.addEventListener('click', () => input.click());
  dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  setupDropzoneEvents(dropzone, handleMediaFile);
  input.addEventListener('change', () => { if (input.files[0]) handleMediaFile(input.files[0]); input.value = ''; });
}

async function handleMediaFile(file) {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  if (!isImage && !isVideo) { showToast('Format non supporté.', 'error'); return; }
  if (isImage && file.size > MAX_IMAGE_SIZE) { showToast('Image trop lourde (5 Mo max).', 'error'); return; }
  if (isVideo && file.size > MAX_VIDEO_SIZE) { showToast('Vidéo trop lourde (50 Mo max).', 'error'); return; }

  const progress = document.getElementById('uploadProgress');
  const bar = progress.querySelector('span');
  progress.hidden = false;
  bar.style.width = '15%';

  try {
    const base64 = await fileToBase64(file);
    bar.style.width = '70%';

    const media = Store.getMedia();
    media.unshift({
      id: Store.generateId('m'),
      name: file.name,
      type: isImage ? 'image' : 'video',
      data: base64,
      size: file.size,
      purpose: 'ad',
      createdAt: new Date().toISOString()
    });
    const ok = Store.setMedia(media);
    bar.style.width = '100%';

    if (!ok) {
      showToast("Stockage local saturé : ce fichier est trop volumineux pour le navigateur. Exportez et allégez votre médiathèque.", 'error');
    } else {
      showToast('Média ajouté à la médiathèque');
      renderMediaGrids();
      refreshPublicSite();
    }
  } catch (err) {
    showToast("Erreur pendant l'import du fichier.", 'error');
  } finally {
    setTimeout(() => { progress.hidden = true; bar.style.width = '0%'; }, 600);
  }
}

function renderMediaGrids() {
  const media = Store.getMedia();
  renderMediaGroup(media.filter(m => m.type === 'image'), document.getElementById('mediaImagesGrid'), 'Aucune image pour le moment.');
  renderMediaGroup(media.filter(m => m.type === 'video'), document.getElementById('mediaVideosGrid'), 'Aucune vidéo pour le moment.');
}

function renderMediaGroup(items, container, emptyText) {
  container.innerHTML = '';
  if (!items.length) { container.innerHTML = `<p class="empty-hint">${emptyText}</p>`; return; }
  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'media-item';
    el.innerHTML = item.type === 'video'
      ? `<video src="${item.data}" muted></video><button class="media-item__remove" aria-label="Supprimer ${escapeHtml(item.name)}">×</button>`
      : `<img src="${item.data}" alt="${escapeHtml(item.name)}" loading="lazy"><button class="media-item__remove" aria-label="Supprimer ${escapeHtml(item.name)}">×</button>`;
    el.querySelector('.media-item__remove').addEventListener('click', () => deleteMedia(item.id));
    container.appendChild(el);
  });
}

function deleteMedia(id) {
  if (!confirm('Supprimer ce média ?')) return;
  Store.setMedia(Store.getMedia().filter(m => m.id !== id));
  renderMediaGrids();
  refreshPublicSite();
  showToast('Média supprimé');
}

/* ---------- 8. PERSONNALISATION / THÈME ---------- */
function bindThemeTab() {
  document.querySelectorAll('input[name="themeChoice"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const cfg = Store.getConfig();
      cfg.theme = radio.value;
      Store.setConfig(cfg);
      refreshPublicSite();
      renderThemeTab();
      showToast('Thème mis à jour');
    });
  });
}

function renderThemeTab() {
  const cfg = Store.getConfig();
  const products = Store.getProducts();
  const detected = detectThemeFromProducts(products);
  document.getElementById('autoThemeDetected').textContent = `(${THEME_LABELS[detected]})`;
  const radio = document.querySelector(`input[name="themeChoice"][value="${cfg.theme || 'auto'}"]`);
  if (radio) radio.checked = true;

  const preview = document.getElementById('livePreview');
  preview.querySelector('.live-preview__title').textContent = cfg.heroTitle;
  preview.querySelector('.live-preview__eyebrow').textContent = cfg.siteName;
}

/* ---------- 9. EXPORT / IMPORT JSON ---------- */
function bindExportImport() {
  document.getElementById('exportBtn').addEventListener('click', () => {
    const data = Store.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `albarka-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Export généré');
  });

  document.getElementById('importInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!confirm('Importer ces données remplacera la configuration, les produits, commandes et médias actuels. Continuer ?')) { e.target.value = ''; return; }
      Store.importAll(data);
      initDashboard();
      refreshPublicSite();
      showToast('Import réussi');
    } catch (err) {
      showToast('Fichier JSON invalide.', 'error');
    } finally {
      e.target.value = '';
    }
  });
}
