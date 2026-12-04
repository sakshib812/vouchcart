import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, MessageCircle, Send } from 'lucide-react';

interface EnquireDetail {
  type?: 'mobile' | 'voucher' | 'utility' | 'general';
  title?: string;
  brand?: string;
  variant?: string;
  denomination?: number;
}

export default function EnquirySheet() {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<EnquireDetail>({ type: 'general', title: 'General Enquiry' });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ reference?: string; error?: string } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<EnquireDetail>;
      setDetail(custom.detail || { type: 'general', title: 'General Enquiry' });
      setResult(null);
      setOpen(true);
    };
    window.addEventListener('vouchcart:enquire', handler);
    return () => window.removeEventListener('vouchcart:enquire', handler);
  }, []);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          customerEmail: email,
          type: detail.type || 'general',
          itemTitle: detail.title || '',
          brand: detail.brand || '',
          variant: detail.variant || '',
          denomination: detail.denomination || null,
          message,
          sourcePage: window.location.pathname
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResult({ reference: data.reference });
      } else {
        setResult({ error: data.message || 'Unable to submit enquiry. Please try again.' });
      }
    } catch {
      setResult({ error: 'Network error. Please use WhatsApp or call +91 9324139662.' });
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Hi Vouchcart, I am interested in ${detail.title || 'your catalog'}${
      detail.denomination ? ` (₹${detail.denomination})` : ''
    }${result?.reference ? ` [Ref: ${result.reference}]` : ''}.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center bg-[#1C2B20]/45 backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Enquiry"
    >
      <div
        className="w-full sm:max-w-lg bg-[#FAF8F4] rounded-t-[28px] sm:rounded-[28px] p-6 pb-safe shadow-2xl border border-white/90 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* iOS Drag Pill */}
        <div className="w-10 h-1.5 rounded-full bg-[#D4C7AE] mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A6833A]">
              Direct Concierge Desk
            </span>
            <h3 className="font-display text-xl font-bold text-[#1C2B20] mt-0.5">
              {detail.title || 'Submit an Enquiry'}
            </h3>
            {(detail.variant || detail.denomination) && (
              <p className="text-xs font-semibold text-[#3D4D42] mt-1">
                {detail.variant ? `Variant: ${detail.variant}` : ''}
                {detail.denomination ? `Denomination: ₹${detail.denomination.toLocaleString('en-IN')}` : ''}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-10 h-10 rounded-full bg-white border border-[#E8E1D3] flex items-center justify-center text-[#1C2B20] cursor-pointer"
            aria-label="Close enquiry sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {result?.reference ? (
          <div className="mt-6 rounded-2xl bg-white p-6 border border-[#E8E1D3] text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div>
              <p className="font-display text-lg font-bold text-[#1C2B20]">Enquiry Received!</p>
              <p className="text-sm text-[#3D4D42] mt-1">
                Reference: <strong className="text-[#1C2B20]">{result.reference}</strong>
              </p>
            </div>
            <a
              href={`https://wa.me/919324139662?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn-gold w-full min-h-[48px] rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Continue on WhatsApp</span>
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {result?.error && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-700">
                {result.error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#3D4D42] mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#D4C7AE] text-[#1C2B20] focus:outline-none focus:border-[#C3A463]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D4D42] mb-1.5">10-Digit Mobile Number *</label>
              <input
                type="tel"
                required
                pattern="[0-9]{10}"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="e.g. 9876543210"
                className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#D4C7AE] text-[#1C2B20] focus:outline-none focus:border-[#C3A463]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D4D42] mb-1.5">Email (Optional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#D4C7AE] text-[#1C2B20] focus:outline-none focus:border-[#C3A463]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D4D42] mb-1.5">Notes / Quantity</label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share quantity, preferred variant, or corporate requirement..."
                className="w-full p-3.5 rounded-xl bg-white border border-[#D4C7AE] text-[#1C2B20] focus:outline-none focus:border-[#C3A463]"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-gold flex-1 min-h-[48px] rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
              </button>
              <a
                href={`https://wa.me/919324139662?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-btn-light min-h-[48px] px-5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span>WhatsApp</span>
              </a>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
