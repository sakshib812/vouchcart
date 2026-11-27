/**
 * Vouchcart - Catalog Filtering, View Switcher & Interactive Enquiry Engine
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. Unified Enquiry Modal Controller
  // =========================================================================
  function initEnquiryModal() {
    const modal = document.getElementById('enquiry-modal');
    const form = document.getElementById('enquiry-form');
    const formView = document.getElementById('modal-form-view');
    const successView = document.getElementById('modal-success-view');
    const successRef = document.getElementById('modal-success-ref');
    const submitBtn = document.getElementById('enquiry-submit-btn');
    const submitError = document.getElementById('modal-submit-error');
    const submitErrorMsg = document.getElementById('modal-submit-error-msg');

    if (!modal || !form) return;

    document.addEventListener('click', function (e) {
      const closeBtn = e.target.closest('[data-modal-close]');
      if (!closeBtn) return;
      e.preventDefault();
      if (typeof modal.close === 'function') modal.close();
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal && typeof modal.close === 'function') modal.close();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.open && typeof modal.close === 'function') modal.close();
    });

    document.addEventListener('click', function (e) {
      const trigger = e.target.closest('[data-enquiry-trigger]');
      if (!trigger) return;

      const type = trigger.getAttribute('data-type') || 'general';
      const title = trigger.getAttribute('data-title') || 'Vouchcart Enquiry';
      const brand = trigger.getAttribute('data-brand') || '';
      const itemId = trigger.getAttribute('data-id') || '';

      form.reset();
      formView.style.display = 'block';
      successView.style.display = 'none';
      if (submitError) submitError.style.display = 'none';
      submitBtn.disabled = false;
      submitBtn.innerText = 'Submit Enquiry';

      document.getElementById('enquiry-type').value = type;
      document.getElementById('enquiry-item-id').value = itemId;
      document.getElementById('enquiry-item-title').value = title;
      document.getElementById('enquiry-brand').value = brand;

      const modalEyebrow = document.getElementById('modal-eyebrow');
      const modalTitle = document.getElementById('enquiry-modal-title');
      const bannerTitle = document.getElementById('modal-banner-title');
      const bannerSubtitle = document.getElementById('modal-banner-subtitle');

      bannerTitle.innerText = title;

      const itemBanner = document.getElementById('modal-item-banner');
      const mobileFields = document.getElementById('mobile-specific-fields');
      const utilityFields = document.getElementById('utility-specific-fields');
      const voucherFields = document.getElementById('voucher-specific-fields');

      modal.setAttribute('data-enquiry-type', type);
      if (itemBanner) itemBanner.style.display = 'flex';
      if (mobileFields) mobileFields.style.display = 'none';
      if (utilityFields) utilityFields.style.display = 'none';
      if (voucherFields) voucherFields.style.display = 'none';

      if (type === 'mobile') {
        modalEyebrow.innerText = 'Smartphone Enquiry';
        modalTitle.innerText = title;
        bannerSubtitle.innerText = (brand ? 'Brand: ' + brand + ' · ' : '') + 'Direct Enquiry to Registered Mail';
        if (mobileFields) mobileFields.style.display = 'block';

        const variantSelect = document.getElementById('modal-variant-select');
        if (variantSelect) {
          variantSelect.innerHTML = '';
          let variants = [];
          try {
            variants = JSON.parse(trigger.getAttribute('data-variants') || '[]');
          } catch (err) {}
          if (variants.length > 0) {
            variants.forEach(function (v) {
              const opt = document.createElement('option');
              const label = v.storage + (v.ram ? ' · ' + v.ram : '');
              opt.value = label;
              opt.innerText = label;
              variantSelect.appendChild(opt);
            });
          } else {
            variantSelect.innerHTML = '<option value="Standard">Standard Model</option>';
          }
        }
      } else if (type === 'utility') {
        modalEyebrow.innerText = 'Utility Service Enquiry';
        modalTitle.innerText = title;
        bannerSubtitle.innerText = 'Provider: ' + (brand || 'Utility Board') + ' · Information & Support';
        if (utilityFields) utilityFields.style.display = 'block';
      } else if (type === 'voucher') {
        modalEyebrow.innerText = 'Brand Gift Card Enquiry';
        modalTitle.innerText = title;
        if (itemBanner) itemBanner.style.display = 'none';
        if (voucherFields) voucherFields.style.display = 'block';

        const denomSelect = document.getElementById('modal-denomination-select');
        if (denomSelect) {
          denomSelect.innerHTML = '';
          let denoms = [];
          try {
            denoms = JSON.parse(trigger.getAttribute('data-denominations') || '[]');
          } catch (err) {}
          if (denoms.length > 0) {
            denoms.forEach(function (d) {
              const opt = document.createElement('option');
              opt.value = d;
              opt.innerText = '₹' + Number(d).toLocaleString('en-IN');
              denomSelect.appendChild(opt);
            });
          } else {
            ['500', '1000', '2000', '5000'].forEach(function (d) {
              const opt = document.createElement('option');
              opt.value = d;
              opt.innerText = '₹' + Number(d).toLocaleString('en-IN');
              denomSelect.appendChild(opt);
            });
          }

          const selectedAmt = trigger.getAttribute('data-selected-amount');
          if (selectedAmt) denomSelect.value = selectedAmt;
        }
      } else {
        modalEyebrow.innerText = 'General Enquiry';
        modalTitle.innerText = 'Submit Enquiry';
        bannerSubtitle.innerText = 'Vouchcart Enquiry Desk';
      }

      if (typeof modal.showModal === 'function') {
        modal.showModal();
        modal._triggerElement = trigger;
      }
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const nameInput = document.getElementById('modal-customer-name');
      const phoneInput = document.getElementById('modal-customer-phone');
      const consentInput = document.getElementById('modal-consent');

      const nameError = document.getElementById('name-error');
      const phoneError = document.getElementById('phone-error');
      const consentError = document.getElementById('consent-error');

      if (nameError) nameError.style.display = 'none';
      if (phoneError) phoneError.style.display = 'none';
      if (consentError) consentError.style.display = 'none';
      if (submitError) submitError.style.display = 'none';

      let isValid = true;

      if (!nameInput.value || nameInput.value.trim().length < 2) {
        if (nameError) nameError.style.display = 'block';
        nameInput.focus();
        isValid = false;
      }

      const phoneClean = (phoneInput.value || '').replace(/\D/g, '');
      if (phoneClean.length !== 10) {
        if (phoneError) phoneError.style.display = 'block';
        if (isValid) phoneInput.focus();
        isValid = false;
      }

      if (consentInput && !consentInput.checked) {
        if (consentError) consentError.style.display = 'block';
        isValid = false;
      }

      if (!isValid) return;

      submitBtn.disabled = true;
      submitBtn.innerText = 'Submitting...';

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      payload.customerPhone = phoneClean;

      try {
        const response = await fetch('/api/enquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.ok && data.success) {
          formView.style.display = 'none';
          successView.style.display = 'block';
          if (successRef) successRef.innerText = data.reference || 'VC-REQ-CONFIRMED';
        } else {
          throw new Error(data.message || 'Server returned an error.');
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Submit Enquiry';
        if (submitError) submitError.style.display = 'flex';
        if (submitErrorMsg) submitErrorMsg.innerText = err.message || 'Unable to submit enquiry right now. Please try again.';
      }
    });
  }

  // =========================================================================
  // 2. SS Mobile-Inspired Catalog Controller (/mobile)
  // =========================================================================
  function initMobileCatalog() {
    const catalogGrid = document.getElementById('mobile-catalog-grid');
    if (!catalogGrid) return;

    const brandCheckboxes = Array.from(document.querySelectorAll('.vc-brand-checkbox'));
    const sortSelect = document.getElementById('sort-filter');
    const searchInput = document.getElementById('catalog-search');
    const cards = Array.from(catalogGrid.querySelectorAll('.vc-phone-card'));
    const emptyState = document.getElementById('catalog-empty-state');
    const countBadge = document.getElementById('catalog-count-badge');
    const clearBtn = document.getElementById('vc-clear-filters');
    const resetBtn = document.getElementById('catalog-reset-btn');
    const accordionBtn = document.getElementById('vc-mobiles-accordion-btn');
    const accordionBody = document.getElementById('vc-mobiles-accordion-body');
    const gridViewBtn = document.getElementById('view-grid-btn');
    const listViewBtn = document.getElementById('view-list-btn');

    // Accordion Toggle
    if (accordionBtn && accordionBody) {
      accordionBtn.addEventListener('click', function () {
        const expanded = accordionBtn.getAttribute('aria-expanded') === 'true';
        accordionBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        accordionBody.style.display = expanded ? 'none' : 'block';
      });
    }

    // Grid / List View Switcher
    if (gridViewBtn && listViewBtn) {
      gridViewBtn.addEventListener('click', function () {
        catalogGrid.classList.remove('is-list-view');
        gridViewBtn.classList.add('is-active');
        listViewBtn.classList.remove('is-active');
      });
      listViewBtn.addEventListener('click', function () {
        catalogGrid.classList.add('is-list-view');
        listViewBtn.classList.add('is-active');
        gridViewBtn.classList.remove('is-active');
      });
    }

    // Card Image Thumbnail Switcher
    catalogGrid.addEventListener('click', function (e) {
      const dot = e.target.closest('.vc-thumb-dot');
      if (!dot) return;
      const card = dot.closest('.vc-phone-card');
      const img = card ? card.querySelector('.vc-phone-img') : null;
      const src = dot.getAttribute('data-thumb-src');
      if (img && src) {
        img.src = src;
        card.querySelectorAll('.vc-thumb-dot').forEach(d => d.classList.remove('is-active'));
        dot.classList.add('is-active');
      }
    });

    function filterAndSortCards() {
      const searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const sortValue = sortSelect ? sortSelect.value : 'popular';
      const selectedBrands = brandCheckboxes
        .filter(cb => cb.checked)
        .map(cb => cb.value.toLowerCase().trim());

      let visibleCount = 0;

      cards.forEach(function (card) {
        const brand = (card.getAttribute('data-brand') || '').toLowerCase().trim();
        const model = (card.getAttribute('data-model') || '').toLowerCase().trim();
        const text = brand + ' ' + model;

        const matchesBrand = selectedBrands.length === 0 || selectedBrands.includes(brand);
        const matchesSearch = !searchTerm || text.includes(searchTerm);

        const isVisible = matchesBrand && matchesSearch;
        card.style.display = isVisible ? 'flex' : 'none';
        if (isVisible) visibleCount++;
      });

      const visibleCards = cards.filter(c => c.style.display !== 'none');
      if (sortValue === 'model-asc') {
        visibleCards.sort((a, b) => (a.getAttribute('data-model') || '').localeCompare(b.getAttribute('data-model') || ''));
      } else if (sortValue === 'model-desc') {
        visibleCards.sort((a, b) => (b.getAttribute('data-model') || '').localeCompare(a.getAttribute('data-model') || ''));
      } else if (sortValue === 'brand-asc') {
        visibleCards.sort((a, b) => (a.getAttribute('data-brand') || '').localeCompare(b.getAttribute('data-brand') || ''));
      }
      visibleCards.forEach(card => catalogGrid.appendChild(card));

      if (emptyState) emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
      if (countBadge) {
        const activeNames = brandCheckboxes.filter(cb => cb.checked).map(cb => cb.value);
        if (searchTerm) {
          countBadge.innerText = 'Search: "' + searchInput.value.trim() + '"';
        } else if (activeNames.length > 0) {
          countBadge.innerText = 'Brand: ' + activeNames.join(', ');
        } else {
          countBadge.innerText = 'All Mobile Phones';
        }
      }
    }

    brandCheckboxes.forEach(cb => cb.addEventListener('change', filterAndSortCards));
    if (sortSelect) sortSelect.addEventListener('change', filterAndSortCards);
    if (searchInput) searchInput.addEventListener('input', filterAndSortCards);

    function resetAllFilters() {
      if (searchInput) searchInput.value = '';
      if (sortSelect) sortSelect.value = 'popular';
      brandCheckboxes.forEach(cb => { cb.checked = false; });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '/mobile');
      }
      filterAndSortCards();
    }

    if (clearBtn) clearBtn.addEventListener('click', resetAllFilters);
    if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);

    // Pre-select brand from URL query (?brand=Apple)
    const urlParams = new URLSearchParams(window.location.search);
    const initialBrand = urlParams.get('brand');
    if (initialBrand) {
      brandCheckboxes.forEach(cb => {
        if (cb.value.toLowerCase() === initialBrand.toLowerCase()) {
          cb.checked = true;
        }
      });
    }

    filterAndSortCards();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initEnquiryModal();
    initMobileCatalog();
  });
})();
