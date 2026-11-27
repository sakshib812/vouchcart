/**
 * Vouchcart - Contact & Enquiry Form Handler
 * Handles floating label states, validation, and async submission to /api/enquiries
 */

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('contact-main-form');
  if (!form) return;

  const formInner = document.getElementById('contact-form-inner');
  const errorBanner = document.getElementById('contact-form-error');
  const errorText = document.getElementById('contact-error-text');
  const submitBtn = document.getElementById('contact-submit-btn');
  const successCard = document.getElementById('contact-form-success');
  const successRef = document.getElementById('contact-success-ref');
  const resetBtn = document.getElementById('contact-reset-btn');

  const floatingInputs = form.querySelectorAll('.form-floating-input, .form-floating-select');
  floatingInputs.forEach(input => {
    function updateFloatingState() {
      const group = input.closest('.form-floating-group');
      if (!group) return;
      if (input.value && input.value.trim() !== '') {
        group.classList.add('has-value');
      } else {
        group.classList.remove('has-value');
      }
    }

    input.addEventListener('input', updateFloatingState);
    input.addEventListener('change', updateFloatingState);
    input.addEventListener('blur', updateFloatingState);
    updateFloatingState();
  });

  const mobileInput = document.getElementById('contact-mobile');
  if (mobileInput) {
    mobileInput.addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (errorBanner) errorBanner.style.display = 'none';

    const firstName = (form.firstName ? form.firstName.value : '').trim();
    const lastName = (form.lastName ? form.lastName.value : '').trim();
    const customerName = `${firstName} ${lastName}`.trim();
    const mobile = (form.mobile ? form.mobile.value : '').replace(/\D/g, '');
    const email = (form.email ? form.email.value : '').trim();
    const userType = form.userType ? form.userType.value : 'Individual';
    const businessName = (form.businessName ? form.businessName.value : '').trim();
    const serviceInterest = form.serviceInterest ? form.serviceInterest.value : 'General';
    const message = (form.message ? form.message.value : '').trim();
    const consent = form.consent ? form.consent.checked : true;

    if (!firstName) {
      showError('Please enter your first name.');
      if (form.firstName) form.firstName.focus();
      return;
    }

    if (mobile.length !== 10) {
      showError('Please enter a valid 10-digit mobile number.');
      if (form.mobile) form.mobile.focus();
      return;
    }

    if (!consent) {
      showError('Please check the consent box to proceed.');
      return;
    }

    const payload = {
      customerName: customerName || 'Customer',
      customerPhone: mobile,
      email: email || '',
      type: 'contact',
      userType: userType,
      businessName: businessName,
      serviceInterest: serviceInterest,
      notes: message ? `[${serviceInterest}] (${userType}) ${message}` : `[${serviceInterest}] (${userType}) Enquiry from Vouchcart`
    };

    setLoading(true);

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
        if (formInner) formInner.style.display = 'none';
        if (successRef) successRef.textContent = data.reference || 'VC-2026-CONFIRMED';
        if (successCard) successCard.style.display = 'block';
        form.reset();
        floatingInputs.forEach(i => i.closest('.form-floating-group')?.classList.remove('has-value'));
      } else {
        showError(data.message || 'Unable to submit enquiry. Please try again.');
      }
    } catch (err) {
      console.error('Submission error:', err);
      showError('A network error occurred. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (successCard) successCard.style.display = 'none';
      if (formInner) formInner.style.display = 'block';
      if (errorBanner) errorBanner.style.display = 'none';
    });
  }

  function showError(msg) {
    if (errorBanner && errorText) {
      errorText.textContent = msg;
      errorBanner.style.display = 'flex';
      errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      alert(msg);
    }
  }

  function setLoading(loading) {
    if (!submitBtn) return;
    submitBtn.disabled = loading;
    if (loading) {
      submitBtn.innerHTML = '<span>Sending enquiry...</span>';
    } else {
      submitBtn.innerHTML = '<span>Submit Enquiry &rarr;</span>';
    }
  }
});
