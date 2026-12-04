(() => {
  // 1. Catalog Page Live Updates (/mobile)
  const catalogGrid = document.getElementById('mobile-catalog-grid');
  async function refreshCatalogStock() {
    if (!catalogGrid) return;
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      const data = await res.json();
      if (!data.success || !Array.isArray(data.products)) return;

      data.products.forEach(p => {
        const card = catalogGrid.querySelector(`[data-slug="${p.slug}"]`);
        if (!card) return;
        const badge = card.querySelector(`[data-stock-badge="${p.slug}"]`);
        const img = card.querySelector('.vc-phone-img');
        const btn = card.querySelector(`[data-stock-btn="${p.slug}"]`);

        if (badge) {
          badge.textContent = p.stockLabel;
          if (p.stockStatus === 'in_stock') {
            badge.style.background = '#dcfce7';
            badge.style.color = '#166534';
          } else if (p.stockStatus === 'low_stock') {
            badge.style.background = '#fef3c7';
            badge.style.color = '#92400e';
          } else {
            badge.style.background = '#fee2e2';
            badge.style.color = '#991b1b';
          }
        }

        if (img) {
          img.style.opacity = p.stockStatus === 'out_of_stock' ? '0.45' : '1';
        }

        const priceWrap = card.querySelector(`[data-price-wrap="${p.slug}"]`);
        if (priceWrap) {
          if (p.displayPrice > 0) {
            let html = `<strong>₹${Number(p.displayPrice).toLocaleString('en-IN')}</strong>`;
            if (p.displayMrp > p.displayPrice && p.displayDiscountPercent) {
              html += ` <span style="text-decoration:line-through; color:#64748b; font-size:12px; margin-left:6px;">₹${Number(p.displayMrp).toLocaleString('en-IN')}</span>`;
              html += ` <span style="color:#15803d; font-size:12px; font-weight:600; margin-left:6px;">${p.displayDiscountPercent}% off</span>`;
            }
            priceWrap.innerHTML = html;
          } else {
            priceWrap.innerHTML = '<span style="color:#64748b; font-size:13px;">Price on request</span>';
          }
        }

        if (btn) {
          if (p.stockStatus === 'out_of_stock') {
            btn.setAttribute('disabled', 'disabled');
            btn.style.opacity = '0.6';
            btn.style.cursor = 'not-allowed';
            btn.style.pointerEvents = 'none';
            btn.innerHTML = '<span>Currently unavailable</span>';
          } else {
            btn.removeAttribute('disabled');
            btn.style.opacity = '1';
            btn.style.cursor = 'pointer';
            btn.style.pointerEvents = 'auto';
            btn.innerHTML = '<span>View &amp; Buy</span>';
          }
        }
      });
    } catch {
      // Ignore transient network errors
    }
  }

  // 2. Detail Page Logic & Live Updates (/mobile/:slug)
  const detailRoot = document.getElementById('phone-detail-root');
  const variantSelect = document.getElementById('variant-select');
  const detailPrice = document.getElementById('detail-price');
  const detailBadge = document.getElementById('detail-stock-badge');
  const openBuyBtn = document.getElementById('open-buy-btn');
  const buyForm = document.getElementById('buy-now-form');
  const qtyInput = document.getElementById('cust-qty');
  const buyFeedback = document.getElementById('buy-feedback');

  function renderSelectedVariant() {
    if (!variantSelect) return;
    const opt = variantSelect.options[variantSelect.selectedIndex];
    if (!opt) return;
    const mrp = parseInt(opt.dataset.mrp || '0', 10);
    const price = parseInt(opt.dataset.price || '0', 10);
    const stock = parseInt(opt.dataset.stock || '0', 10);
    const threshold = parseInt(opt.dataset.threshold || '3', 10);

    if (detailPrice) {
      if (price > 0) {
        let html = `<strong>₹${price.toLocaleString('en-IN')}</strong>`;
        if (mrp > price) {
          const pct = Math.round(((mrp - price) / mrp) * 100);
          html += ` <span style="text-decoration:line-through; color:#64748b; font-size:14px; font-weight:400; margin-left:8px;">₹${mrp.toLocaleString('en-IN')}</span>`;
          html += ` <span style="color:#15803d; font-size:13px; font-weight:600; margin-left:6px;">${pct}% off</span>`;
        }
        detailPrice.innerHTML = html;
      } else {
        detailPrice.innerHTML = '<span style="color:#64748b; font-size:16px; font-weight:500;">Price on request</span>';
      }
    }

    if (detailBadge) {
      if (stock <= 0) {
        detailBadge.textContent = 'Out of stock';
        detailBadge.style.background = '#fee2e2';
        detailBadge.style.color = '#991b1b';
      } else if (stock <= threshold) {
        detailBadge.textContent = `Only ${stock} left`;
        detailBadge.style.background = '#fef3c7';
        detailBadge.style.color = '#92400e';
      } else {
        detailBadge.textContent = 'In stock';
        detailBadge.style.background = '#dcfce7';
        detailBadge.style.color = '#166534';
      }
    }

    if (openBuyBtn) {
      if (stock <= 0) {
        openBuyBtn.disabled = true;
        openBuyBtn.textContent = 'Out of stock';
        openBuyBtn.style.opacity = '0.6';
        openBuyBtn.style.cursor = 'not-allowed';
        openBuyBtn.dataset.mode = 'oos';
        if (buyForm) buyForm.hidden = true;
      } else if (price <= 0) {
        openBuyBtn.disabled = false;
        openBuyBtn.textContent = 'Enquire for price';
        openBuyBtn.style.opacity = '1';
        openBuyBtn.style.cursor = 'pointer';
        openBuyBtn.dataset.mode = 'enquire';
        if (buyForm) buyForm.hidden = true;
      } else {
        openBuyBtn.disabled = false;
        openBuyBtn.textContent = 'Buy now';
        openBuyBtn.style.opacity = '1';
        openBuyBtn.style.cursor = 'pointer';
        openBuyBtn.dataset.mode = 'buy';
      }
    }

    if (qtyInput && stock > 0) {
      qtyInput.max = String(stock);
      if (parseInt(qtyInput.value, 10) > stock) {
        qtyInput.value = String(stock);
      }
    }
  }

  async function refreshDetailStock() {
    if (!detailRoot || !variantSelect) return;
    const slug = detailRoot.dataset.slug;
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!data.success || !data.product) return;

      const selectedId = variantSelect.value;
      data.product.variants.forEach(v => {
        const opt = Array.from(variantSelect.options).find(o => String(o.value) === String(v.id));
        if (opt) {
          opt.dataset.mrp = String(v.mrp || 0);
          opt.dataset.price = String(v.price);
          opt.dataset.stock = String(v.stock_quantity);
          opt.dataset.threshold = String(v.low_stock_threshold);
        }
      });
      variantSelect.value = selectedId;
      renderSelectedVariant();
    } catch {
      // Ignore transient errors
    }
  }

  if (variantSelect) {
    renderSelectedVariant();
    variantSelect.addEventListener('change', renderSelectedVariant);
  }

  if (openBuyBtn && buyForm) {
    openBuyBtn.addEventListener('click', () => {
      if (openBuyBtn.dataset.mode === 'enquire' && detailRoot) {
        window.location.href = `/enquiry?id=${encodeURIComponent(detailRoot.dataset.slug)}&type=mobile`;
        return;
      }
      buyForm.hidden = !buyForm.hidden;
    });
  }

  if (buyForm) {
    buyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (buyFeedback) buyFeedback.hidden = true;

      const submitBtn = document.getElementById('submit-order-btn');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const payload = {
          variantId: parseInt(variantSelect.value, 10),
          quantity: parseInt(qtyInput.value, 10),
          name: document.getElementById('cust-name').value.trim(),
          phone: document.getElementById('cust-phone').value.trim(),
          email: document.getElementById('cust-email').value.trim(),
          address: document.getElementById('cust-address').value.trim(),
          notes: document.getElementById('cust-notes').value.trim(),
          website: document.getElementById('hp-website')?.value || ''
        };

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
          if (buyFeedback) {
            buyFeedback.style.background = '#fee2e2';
            buyFeedback.style.color = '#991b1b';
            buyFeedback.textContent = data.message || 'Unable to place order.';
            buyFeedback.hidden = false;
          }
          await refreshDetailStock();
          return;
        }

        if (buyFeedback) {
          buyFeedback.style.background = '#dcfce7';
          buyFeedback.style.color = '#166534';
          buyFeedback.textContent = data.message || `Order ${data.orderNumber} placed!`;
          buyFeedback.hidden = false;
        }
        buyForm.reset();
        await refreshDetailStock();
      } catch {
        if (buyFeedback) {
          buyFeedback.style.background = '#fee2e2';
          buyFeedback.style.color = '#991b1b';
          buyFeedback.textContent = 'Network error. Please try again.';
          buyFeedback.hidden = false;
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // 3. SSE + 10s visibility-aware polling
  if (catalogGrid || detailRoot) {
    const refreshAll = () => {
      if (catalogGrid) refreshCatalogStock();
      if (detailRoot) refreshDetailStock();
    };

    if (typeof EventSource !== 'undefined') {
      const es = new EventSource('/api/events');
      es.addEventListener('stock_update', refreshAll);
    }

    setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshAll();
      }
    }, 10000);
  }
})();
