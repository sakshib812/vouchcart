(() => {
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

  // App Shell: Sidebar collapse & mobile drawer & global search
  const shellEl = document.getElementById('r-shell');
  const collapseBtn = document.getElementById('r-collapse-btn');
  const hamburgerBtn = document.getElementById('r-hamburger');
  if (shellEl && collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      shellEl.classList.toggle('is-collapsed');
    });
  }
  if (shellEl && hamburgerBtn) {
    hamburgerBtn.addEventListener('click', () => {
      shellEl.classList.toggle('is-drawer-open');
    });
  }
  const globalSearch = document.getElementById('r-global-search');
  if (globalSearch) {
    globalSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && globalSearch.value.trim()) {
        const q = encodeURIComponent(globalSearch.value.trim());
        window.location.href = `/retailer/inventory?q=${q}`;
      }
    });
  }

  // Login page: password toggle & loading state
  const togglePwBtn = document.getElementById('toggle-pw-btn');
  const loginPwInput = document.getElementById('login-password');
  if (togglePwBtn && loginPwInput) {
    togglePwBtn.addEventListener('click', () => {
      const isHidden = loginPwInput.type === 'password';
      loginPwInput.type = isHidden ? 'text' : 'password';
      togglePwBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      togglePwBtn.setAttribute('title', isHidden ? 'Hide password' : 'Show password');
    });
  }
  const loginForm = document.getElementById('retailer-login-form');
  const loginSubmitBtn = document.getElementById('login-submit-btn');
  if (loginForm && loginSubmitBtn) {
    loginForm.addEventListener('submit', () => {
      loginSubmitBtn.disabled = true;
      loginSubmitBtn.textContent = 'Signing in...';
    });
  }

  async function apiFetch(url, options = {}) {
    const headers = { ...(options.headers || {}), 'x-csrf-token': csrfToken };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Request failed');
    }
    return data;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Toast notification
  const toastEl = document.getElementById('r-toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
  }

  // Reusable Modal with focus trap, Esc, click-outside, focus return
  const backdrop = document.getElementById('r-modal-backdrop');
  const modalEl = document.getElementById('r-modal');
  const modalTitle = document.getElementById('r-modal-title');
  const modalSubtitle = document.getElementById('r-modal-subtitle');
  const modalBody = document.getElementById('r-modal-body');
  const modalCloseBtn = document.getElementById('r-modal-close');

  let lastTriggerEl = null;
  let isModalSaving = false;

  function setModalSaving(saving) {
    isModalSaving = saving;
    if (modalCloseBtn) modalCloseBtn.disabled = saving;
  }

  function closeModal() {
    if (!backdrop || isModalSaving) return;
    backdrop.hidden = true;
    modalBody.innerHTML = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
    lastTriggerEl = null;
  }

  function openModal({ title, subtitle = '', wide = false, html, triggerEl = null, onMount }) {
    if (!backdrop) return;
    lastTriggerEl = triggerEl || document.activeElement;
    modalEl.className = `r-modal ${wide ? 'r-modal--wide' : 'r-modal--form'}`;
    modalTitle.textContent = title;
    if (subtitle) {
      modalSubtitle.textContent = subtitle;
      modalSubtitle.hidden = false;
    } else {
      modalSubtitle.hidden = true;
    }
    modalBody.innerHTML = html;
    backdrop.hidden = false;

    const focusables = modalEl.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusables.length > 0) focusables[0].focus();

    if (typeof onMount === 'function') {
      onMount({ closeModal, setModalSaving });
    }
  }

  modalCloseBtn?.addEventListener('click', closeModal);
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (!backdrop || backdrop.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = Array.from(modalEl.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'));
      if (focusables.length === 0) return;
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
  });

  // Row "..." dropdown menu
  document.addEventListener('click', (e) => {
    const menuBtn = e.target.closest('[data-row-menu-btn]');
    document.querySelectorAll('.r-menu-dropdown').forEach(d => {
      if (!menuBtn || d !== menuBtn.nextElementSibling) d.hidden = true;
    });
    if (menuBtn) {
      const dd = menuBtn.nextElementSibling;
      dd.hidden = !dd.hidden;
      menuBtn.setAttribute('aria-expanded', String(!dd.hidden));
    }
  });

  // a) "+ Stock" Card
  document.querySelectorAll('[data-quick-restock]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.quickRestock;
      const label = btn.dataset.label || 'Variant';
      const sku = btn.dataset.sku || '';
      const current = parseInt(btn.dataset.current || '0', 10);

      openModal({
        title: 'Add stock',
        subtitle: `${label}${sku ? ' • SKU: ' + sku : ''} • Current stock: ${current}`,
        triggerEl: btn,
        html: `
          <form id="m-restock-form">
            <div class="r-field">
              <label for="m-restock-qty">Quantity to add *</label>
              <input id="m-restock-qty" type="number" min="1" value="1" class="r-input" required>
            </div>
            <div class="r-field">
              <label for="m-restock-note">Note (optional)</label>
              <input id="m-restock-note" type="text" class="r-input" placeholder="e.g. New shipment">
            </div>
            <div id="m-restock-preview" class="r-modal__preview">
              New stock will be <strong>${current} + 1 = ${current + 1}</strong>
            </div>
            <div id="m-restock-err" class="r-alert r-alert--error" hidden></div>
            <div class="r-modal__footer">
              <button type="button" class="r-btn" data-m-cancel>Cancel</button>
              <button type="submit" id="m-restock-submit" class="r-btn r-btn--primary">Add stock</button>
            </div>
          </form>
        `,
        onMount: ({ closeModal, setModalSaving }) => {
          const qtyInp = document.getElementById('m-restock-qty');
          const preview = document.getElementById('m-restock-preview');
          const errEl = document.getElementById('m-restock-err');
          const submitBtn = document.getElementById('m-restock-submit');

          qtyInp.addEventListener('input', () => {
            const add = Math.max(0, parseInt(qtyInp.value || '0', 10) || 0);
            preview.innerHTML = `New stock will be <strong>${current} + ${add} = ${current + add}</strong>`;
          });
          document.querySelector('[data-m-cancel]').addEventListener('click', closeModal);

          document.getElementById('m-restock-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            errEl.hidden = true;
            const qty = parseInt(qtyInp.value, 10);
            if (!Number.isFinite(qty) || qty < 1) {
              errEl.textContent = 'Quantity must be at least 1.';
              errEl.hidden = false;
              return;
            }
            setModalSaving(true);
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';
            try {
              await apiFetch(`/api/retailer/variants/${id}/restock`, {
                method: 'POST',
                body: JSON.stringify({ quantity: qty, note: document.getElementById('m-restock-note').value.trim() || 'Restock' })
              });
              setModalSaving(false);
              closeModal();
              showToast('Stock added.');
              setTimeout(() => window.location.reload(), 400);
            } catch (err) {
              setModalSaving(false);
              submitBtn.disabled = false;
              submitBtn.textContent = 'Add stock';
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        }
      });
    });
  });

  // b) "Adjust" Card
  document.querySelectorAll('[data-adjust-stock]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.adjustStock;
      const current = parseInt(btn.dataset.current || '0', 10);
      const label = btn.dataset.label || 'Variant';
      const sku = btn.dataset.sku || '';

      openModal({
        title: 'Adjust stock',
        subtitle: `${label}${sku ? ' • SKU: ' + sku : ''} • Current stock: ${current}`,
        triggerEl: btn,
        html: `
          <form id="m-adjust-form">
            <div class="r-field">
              <label for="m-adj-qty">Correct quantity *</label>
              <input id="m-adj-qty" type="number" min="0" value="${current}" class="r-input" required>
            </div>
            <div class="r-field">
              <label for="m-adj-reason">Reason *</label>
              <select id="m-adj-reason" class="r-select" required>
                <option value="Counting correction">Counting correction</option>
                <option value="Damaged">Damaged</option>
                <option value="Lost">Lost</option>
                <option value="Returned to supplier">Returned to supplier</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="r-field">
              <label for="m-adj-note">Optional note</label>
              <input id="m-adj-note" type="text" class="r-input" placeholder="Additional details">
            </div>
            <div id="m-adj-preview" class="r-modal__preview">Change: <strong>0</strong> (from ${current} to ${current})</div>
            <div id="m-adj-warn" class="r-alert r-alert--error" ${current === 0 ? '' : 'hidden'}>
              This phone will show as Out of stock on the website.
            </div>
            <div id="m-adj-err" class="r-alert r-alert--error" hidden></div>
            <div class="r-modal__footer">
              <button type="button" class="r-btn" data-m-cancel>Cancel</button>
              <button type="submit" id="m-adj-submit" class="r-btn r-btn--primary">Save adjustment</button>
            </div>
          </form>
        `,
        onMount: ({ closeModal, setModalSaving }) => {
          const qtyInp = document.getElementById('m-adj-qty');
          const preview = document.getElementById('m-adj-preview');
          const warn = document.getElementById('m-adj-warn');
          const errEl = document.getElementById('m-adj-err');
          const submitBtn = document.getElementById('m-adj-submit');

          qtyInp.addEventListener('input', () => {
            const next = Math.max(0, parseInt(qtyInp.value || '0', 10) || 0);
            const delta = next - current;
            const sign = delta > 0 ? '+' : '';
            preview.innerHTML = `Change: <strong>${sign}${delta}</strong> (from ${current} to ${next})`;
            warn.hidden = next !== 0;
          });
          document.querySelector('[data-m-cancel]').addEventListener('click', closeModal);

          document.getElementById('m-adjust-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            errEl.hidden = true;
            const targetQuantity = parseInt(qtyInp.value, 10);
            if (!Number.isFinite(targetQuantity) || targetQuantity < 0) {
              errEl.textContent = 'Quantity must be 0 or greater.';
              errEl.hidden = false;
              return;
            }
            const reasonSel = document.getElementById('m-adj-reason').value;
            const extraNote = document.getElementById('m-adj-note').value.trim();
            const reason = extraNote ? `${reasonSel}: ${extraNote}` : reasonSel;

            setModalSaving(true);
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';
            try {
              await apiFetch(`/api/retailer/variants/${id}/adjust`, {
                method: 'POST',
                body: JSON.stringify({ targetQuantity, reason })
              });
              setModalSaving(false);
              closeModal();
              showToast('Stock adjusted.');
              setTimeout(() => window.location.reload(), 400);
            } catch (err) {
              setModalSaving(false);
              submitBtn.disabled = false;
              submitBtn.textContent = 'Save adjustment';
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        }
      });
    });
  });

  // c) "Edit" Card
  document.querySelectorAll('[data-edit-variant]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.editVariant;
      const brands = JSON.parse(document.getElementById('inventory-table')?.dataset.brands || '[]');
      const brandOpts = brands.map(b => `<option value="${b.id}" ${String(b.id) === String(btn.dataset.brandId) ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('');

      openModal({
        title: 'Edit phone & variant',
        triggerEl: btn,
        html: `
          <form id="m-edit-form" enctype="multipart/form-data">
            <div class="r-form-grid">
              <div class="r-field">
                <label for="m-ed-brand">Brand</label>
                <select id="m-ed-brand" name="brandId" class="r-select">${brandOpts}</select>
              </div>
              <div class="r-field">
                <label for="m-ed-model">Model *</label>
                <input id="m-ed-model" name="model" type="text" class="r-input" value="${escapeHtml(btn.dataset.model)}" required>
              </div>
            </div>
            <div class="r-field">
              <label for="m-ed-desc">Description</label>
              <textarea id="m-ed-desc" name="description" rows="2" class="r-textarea">${escapeHtml(btn.dataset.description)}</textarea>
            </div>
            <div class="r-form-grid">
              <div class="r-field">
                <label for="m-ed-img">Replace image</label>
                <input id="m-ed-img" name="image" type="file" accept="image/jpeg,image/png,image/webp">
              </div>
              <div class="r-field" style="justify-content:center;">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                  <input id="m-ed-active" type="checkbox" ${btn.dataset.active === '1' ? 'checked' : ''}> Active on website
                </label>
              </div>
            </div>
            <div class="r-form-grid">
              <div class="r-field">
                <label for="m-ed-storage">Storage</label>
                <input id="m-ed-storage" name="storage" type="text" class="r-input" value="${escapeHtml(btn.dataset.storage)}">
              </div>
              <div class="r-field">
                <label for="m-ed-ram">RAM</label>
                <input id="m-ed-ram" name="ram" type="text" class="r-input" value="${escapeHtml(btn.dataset.ram)}">
              </div>
              <div class="r-field">
                <label for="m-ed-colour">Colour</label>
                <input id="m-ed-colour" name="colour" type="text" class="r-input" value="${escapeHtml(btn.dataset.colour)}">
              </div>
            </div>
            <div class="r-form-grid">
              <div class="r-field">
                <label for="m-ed-mrp">MRP (INR) *</label>
                <input id="m-ed-mrp" name="mrp" type="number" min="1" class="r-input" value="${escapeHtml(btn.dataset.mrp || '0')}" required>
              </div>
              <div class="r-field">
                <label for="m-ed-price">Selling price (INR) *</label>
                <input id="m-ed-price" name="price" type="number" min="1" class="r-input" value="${escapeHtml(btn.dataset.price || '0')}" required>
              </div>
              <div class="r-field">
                <label for="m-ed-thresh">Low-stock threshold</label>
                <input id="m-ed-thresh" name="low_stock_threshold" type="number" min="0" class="r-input" value="${escapeHtml(btn.dataset.threshold || '3')}">
              </div>
            </div>
            <div id="m-ed-disc-preview" class="r-modal__preview">Discount: —</div>
            <div id="m-ed-err" class="r-alert r-alert--error" hidden></div>
            <div class="r-modal__footer">
              <button type="button" class="r-btn" data-m-cancel>Cancel</button>
              <button type="submit" id="m-ed-submit" class="r-btn r-btn--primary">Save changes</button>
            </div>
          </form>
        `,
        onMount: ({ closeModal, setModalSaving }) => {
          const mrpInp = document.getElementById('m-ed-mrp');
          const priceInp = document.getElementById('m-ed-price');
          const discPreview = document.getElementById('m-ed-disc-preview');
          const errEl = document.getElementById('m-ed-err');
          const submitBtn = document.getElementById('m-ed-submit');

          function updateDiscountPreview() {
            const mrp = parseInt(mrpInp.value || '0', 10) || 0;
            const price = parseInt(priceInp.value || '0', 10) || 0;
            if (mrp > price && price > 0) {
              const pct = Math.round(((mrp - price) / mrp) * 100);
              discPreview.innerHTML = `Discount preview: <strong>${pct}% off</strong> (₹${price.toLocaleString('en-IN')} vs MRP ₹${mrp.toLocaleString('en-IN')})`;
            } else {
              discPreview.textContent = 'Discount preview: No discount shown';
            }
          }
          updateDiscountPreview();
          mrpInp.addEventListener('input', updateDiscountPreview);
          priceInp.addEventListener('input', updateDiscountPreview);
          document.querySelector('[data-m-cancel]').addEventListener('click', closeModal);

          document.getElementById('m-edit-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            errEl.hidden = true;
            const mrp = parseInt(mrpInp.value, 10);
            const price = parseInt(priceInp.value, 10);
            if (!Number.isFinite(price) || price <= 0) {
              errEl.textContent = 'Selling price must be greater than 0.';
              errEl.hidden = false;
              return;
            }
            if (!Number.isFinite(mrp) || mrp < price) {
              errEl.textContent = 'MRP must be greater than or equal to selling price.';
              errEl.hidden = false;
              return;
            }

            const fd = new FormData(e.target);
            fd.set('is_active', document.getElementById('m-ed-active').checked ? '1' : '0');

            setModalSaving(true);
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';
            try {
              await apiFetch(`/api/retailer/variants/${id}`, { method: 'PATCH', body: fd });
              setModalSaving(false);
              closeModal();
              showToast('Details updated.');
              setTimeout(() => window.location.reload(), 400);
            } catch (err) {
              setModalSaving(false);
              submitBtn.disabled = false;
              submitBtn.textContent = 'Save changes';
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        }
      });
    });
  });

  // d) "Hide / Show" Confirmation Card
  document.querySelectorAll('[data-toggle-product]').forEach(btn => {
    btn.addEventListener('click', () => {
      const productId = btn.dataset.toggleProduct;
      const isActive = btn.dataset.active === '1';
      const label = btn.dataset.label || 'this phone';
      const actionLabel = isActive ? 'Hide' : 'Show';

      openModal({
        title: `${actionLabel} ${label}?`,
        triggerEl: btn,
        html: `
          <p style="margin:0 0 12px; color:var(--r-muted);">
            ${isActive
              ? 'Hidden phones are not visible on the website; stock and orders are kept.'
              : 'This phone will become visible on the public website.'}
          </p>
          <div id="m-tog-err" class="r-alert r-alert--error" hidden></div>
          <div class="r-modal__footer">
            <button type="button" class="r-btn" data-m-cancel>Cancel</button>
            <button type="button" id="m-tog-submit" class="r-btn ${isActive ? 'r-btn--danger-outline' : 'r-btn--primary'}">${actionLabel}</button>
          </div>
        `,
        onMount: ({ closeModal, setModalSaving }) => {
          document.querySelector('[data-m-cancel]').addEventListener('click', closeModal);
          const submitBtn = document.getElementById('m-tog-submit');
          const errEl = document.getElementById('m-tog-err');
          submitBtn.addEventListener('click', async () => {
            setModalSaving(true);
            submitBtn.disabled = true;
            try {
              await apiFetch(`/api/retailer/products/${productId}/toggle`, { method: 'PATCH' });
              setModalSaving(false);
              closeModal();
              showToast(`Phone ${isActive ? 'hidden' : 'shown'}.`);
              setTimeout(() => window.location.reload(), 400);
            } catch (err) {
              setModalSaving(false);
              submitBtn.disabled = false;
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        }
      });
    });
  });

  // e) "History" Card
  document.querySelectorAll('[data-history-variant]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.historyVariant;
      const label = btn.dataset.label || 'Variant';
      openModal({
        title: 'Stock history',
        subtitle: label,
        wide: true,
        triggerEl: btn,
        html: `<p style="color:var(--r-muted);">Loading stock movements...</p>`,
        onMount: async () => {
          try {
            const data = await apiFetch(`/api/retailer/variants/${id}/history`);
            if (!data.movements || data.movements.length === 0) {
              modalBody.innerHTML = '<p style="color:var(--r-muted);">No stock movements recorded yet.</p>';
              return;
            }
            const rows = data.movements.map(m => `
              <tr>
                <td>${escapeHtml(m.created_at)}</td>
                <td><span class="r-badge r-badge--gray">${escapeHtml(m.type)}</span></td>
                <td><strong style="color:${m.quantity_change >= 0 ? 'var(--r-success)' : 'var(--r-danger)'};">${m.quantity_change > 0 ? '+' + m.quantity_change : m.quantity_change}</strong></td>
                <td><strong>${m.balance_after}</strong></td>
                <td>${escapeHtml(m.note || '—')}</td>
                <td>${escapeHtml(m.user_name || 'System')}</td>
              </tr>
            `).join('');
            modalBody.innerHTML = `
              <div class="r-table-wrap">
                <table class="r-table">
                  <thead>
                    <tr><th>Date</th><th>Type</th><th>Change</th><th>Balance</th><th>Note</th><th>Who</th></tr>
                  </thead>
                  <tbody>${rows}</tbody>
                </table>
              </div>
            `;
          } catch (err) {
            modalBody.innerHTML = `<div class="r-alert r-alert--error">${escapeHtml(err.message)}</div>`;
          }
        }
      });
    });
  });

  // Inventory Filters & Sorting
  const invTable = document.getElementById('inventory-table');
  if (invTable) {
    const brandSel = document.getElementById('filter-brand');
    const statusSel = document.getElementById('filter-status');
    const searchInp = document.getElementById('filter-search');
    const tbody = invTable.querySelector('tbody');

    function applyFilters() {
      const b = (brandSel?.value || '').toLowerCase();
      const s = (statusSel?.value || '').toLowerCase();
      const q = (searchInp?.value || '').trim().toLowerCase();
      tbody.querySelectorAll('tr').forEach(tr => {
        const matchBrand = !b || (tr.dataset.brand || '').toLowerCase() === b;
        const matchStatus = !s || (tr.dataset.status || '').toLowerCase() === s;
        const matchSearch = !q || (tr.dataset.model || '').toLowerCase().includes(q) || (tr.dataset.sku || '').toLowerCase().includes(q);
        tr.hidden = !(matchBrand && matchStatus && matchSearch);
      });
    }
    brandSel?.addEventListener('change', applyFilters);
    statusSel?.addEventListener('change', applyFilters);
    searchInp?.addEventListener('input', applyFilters);

    let sortDir = 1;
    invTable.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        sortDir *= -1;
        const rows = Array.from(tbody.querySelectorAll('tr'));
        rows.sort((a, b) => {
          const av = a.dataset[key] || '';
          const bv = b.dataset[key] || '';
          const an = Number(av);
          const bn = Number(bv);
          if (!Number.isNaN(an) && !Number.isNaN(bn) && ['mrp', 'price', 'remaining', 'sold'].includes(key)) {
            return (an - bn) * sortDir;
          }
          return av.localeCompare(bv) * sortDir;
        });
        rows.forEach(r => tbody.appendChild(r));
      });
    });
  }

  // Add New Phone Modal
  const addModal = document.getElementById('add-phone-modal');
  const openAddBtn = document.getElementById('open-add-phone');
  if (addModal && openAddBtn) {
    openAddBtn.addEventListener('click', () => { addModal.hidden = false; });
    addModal.querySelectorAll('[data-close-modal]').forEach(b => {
      b.addEventListener('click', () => { addModal.hidden = true; });
    });
    const addForm = document.getElementById('add-phone-form');
    const errBox = document.getElementById('add-phone-error');
    addForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      const fd = new FormData(addForm);
      const variant = {
        storage: document.getElementById('v-storage').value.trim(),
        ram: document.getElementById('v-ram').value.trim(),
        colour: document.getElementById('v-colour').value.trim(),
        price: document.getElementById('v-price').value,
        openingStock: document.getElementById('v-stock').value,
        lowStockThreshold: document.getElementById('v-threshold').value
      };
      fd.set('variants', JSON.stringify([variant]));
      try {
        await apiFetch('/api/retailer/products', { method: 'POST', body: fd });
        window.location.reload();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });
  }

  // Order Detail Update
  const orderForm = document.getElementById('order-update-form');
  if (orderForm) {
    const msgBox = document.getElementById('order-update-msg');
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      msgBox.hidden = true;
      const orderId = orderForm.dataset.orderId;
      try {
        await apiFetch(`/api/retailer/orders/${orderId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: document.getElementById('o-status').value,
            payment_status: document.getElementById('o-payment').value,
            notes: document.getElementById('o-notes').value
          })
        });
        msgBox.className = 'r-alert r-alert--success';
        msgBox.textContent = 'Order updated.';
        msgBox.hidden = false;
      } catch (err) {
        msgBox.className = 'r-alert r-alert--error';
        msgBox.textContent = err.message;
        msgBox.hidden = false;
      }
    });
  }

  // Users Management (modal-based password reset)
  const addUserForm = document.getElementById('add-user-form');
  if (addUserForm) {
    const msgBox = document.getElementById('user-form-msg');
    addUserForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      msgBox.hidden = true;
      try {
        await apiFetch('/api/retailer/users', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('u-name').value.trim(),
            email: document.getElementById('u-email').value.trim(),
            password: document.getElementById('u-password').value,
            role: document.getElementById('u-role').value
          })
        });
        window.location.reload();
      } catch (err) {
        msgBox.className = 'r-alert r-alert--error';
        msgBox.textContent = err.message;
        msgBox.hidden = false;
      }
    });
  }

  document.querySelectorAll('[data-toggle-user]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/api/retailer/users/${btn.dataset.toggleUser}/toggle`, { method: 'PATCH' });
        window.location.reload();
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  document.querySelectorAll('[data-reset-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const userId = btn.dataset.resetPw;
      const email = btn.dataset.email || '';
      openModal({
        title: 'Reset password',
        subtitle: email,
        triggerEl: btn,
        html: `
          <form id="m-pw-form">
            <div class="r-field">
              <label for="m-pw-input">New password (min 6 chars) *</label>
              <input id="m-pw-input" type="password" minlength="6" class="r-input" required>
            </div>
            <div id="m-pw-err" class="r-alert r-alert--error" hidden></div>
            <div class="r-modal__footer">
              <button type="button" class="r-btn" data-m-cancel>Cancel</button>
              <button type="submit" id="m-pw-submit" class="r-btn r-btn--primary">Update password</button>
            </div>
          </form>
        `,
        onMount: ({ closeModal, setModalSaving }) => {
          document.querySelector('[data-m-cancel]').addEventListener('click', closeModal);
          const errEl = document.getElementById('m-pw-err');
          const submitBtn = document.getElementById('m-pw-submit');
          document.getElementById('m-pw-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const pw = document.getElementById('m-pw-input').value;
            setModalSaving(true);
            submitBtn.disabled = true;
            try {
              await apiFetch(`/api/retailer/users/${userId}/reset-password`, {
                method: 'POST',
                body: JSON.stringify({ password: pw })
              });
              setModalSaving(false);
              closeModal();
              showToast('Password updated.');
            } catch (err) {
              setModalSaving(false);
              submitBtn.disabled = false;
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        }
      });
    });
  });
})();
