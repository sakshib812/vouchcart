/**
 * Payment module - currently supports 'pay_at_shop' only.
 * Structured so an online payment gateway can be plugged in later.
 */

const SUPPORTED_MODES = {
  pay_at_shop: {
    code: 'pay_at_shop',
    label: 'Pay at shop / on delivery'
  }
};

function getPaymentMode(mode) {
  return SUPPORTED_MODES[mode] || SUPPORTED_MODES.pay_at_shop;
}

function getDefaultPaymentStatus(mode) {
  if (mode === 'pay_at_shop') return 'unpaid';
  return 'unpaid';
}

module.exports = {
  SUPPORTED_MODES,
  getPaymentMode,
  getDefaultPaymentStatus
};
