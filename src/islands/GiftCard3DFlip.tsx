import React, { useState } from 'react';

interface Props {
  name: string;
  category: string;
  image: string;
  amounts: number[];
}

export default function GiftCard3DFlip({ name, category, image, amounts }: Props) {
  const [flipped, setFlipped] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(amounts[0] || 500);

  const openEnquiry = () => {
    window.dispatchEvent(
      new CustomEvent('vouchcart:enquire', {
        detail: {
          type: 'voucher',
          title: `${name} Gift Card`,
          brand: name,
          denomination: selectedAmount
        }
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Interactive 3D Flip Card */}
      <div
        className="relative mx-auto w-full max-w-[400px] aspect-[1.58/1] cursor-pointer [perspective:1200px]"
        onClick={() => setFlipped(!flipped)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setFlipped(!flipped)}
        aria-label={`Flip ${name} 3D gift card`}
      >
        <div
          className={`relative w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          {/* Front Face */}
          <div className="absolute inset-0 rounded-[24px] overflow-hidden bg-gradient-to-br from-[#1C2B20] via-[#263B2C] to-[#111C14] p-6 text-white shadow-[0_24px_48px_-14px_rgba(28,43,32,0.45)] border border-[#DFC27D]/40 [backface-visibility:hidden] flex flex-col justify-between">
            <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#DFC27D]/20 blur-2xl" />
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-[#F5E4B8]">
                {category}
              </span>
              <span className="text-xs font-medium text-white/70">Tap to flip 3D ↻</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-md flex items-center justify-center overflow-hidden shrink-0">
                <img src={image} alt={name} className="w-full h-full object-contain" />
              </div>
              <div>
                <p className="font-display text-xl font-bold leading-tight">{name}</p>
                <p className="text-sm text-[#DFC27D] font-semibold mt-0.5">
                  Selected: ₹{selectedAmount.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/70 border-t border-white/15 pt-3">
              <span>VOUCHCART DIGITAL VOUCHER</span>
              <span>INSTANT DISPATCH</span>
            </div>
          </div>

          {/* Back Face */}
          <div className="absolute inset-0 rounded-[24px] overflow-hidden bg-gradient-to-br from-[#FAF8F4] to-[#EFE7D6] p-6 text-[#1C2B20] shadow-[0_24px_48px_-14px_rgba(28,43,32,0.35)] border border-[#C3A463]/40 [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col justify-between">
            <div className="h-9 -mx-6 -mt-2 bg-[#1C2B20] flex items-center px-6 text-[11px] tracking-widest text-[#DFC27D] font-semibold">
              VERIFIED BRAND PARTNER
            </div>
            <div className="space-y-2 text-xs text-[#3D4D42]">
              <p className="font-bold text-sm text-[#1C2B20]">How Redemption Works</p>
              <p>1. Choose your denomination and submit an instant enquiry.</p>
              <p>2. Receive verified digital voucher code & PIN via email/WhatsApp.</p>
              <p>3. Redeem directly on {name} checkout or app wallet.</p>
            </div>
            <div className="text-[11px] font-semibold text-[#A6833A]">
              Tap card to return to front ↺
            </div>
          </div>
        </div>
      </div>

      {/* Denomination Selector */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#6B786F]">
          Select Denomination
        </p>
        <div className="flex flex-wrap gap-2.5">
          {amounts.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setSelectedAmount(amt)}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                selectedAmount === amt
                  ? 'bg-[#1C2B20] text-[#F5E4B8] shadow-md'
                  : 'bg-white/80 text-[#1C2B20] border border-[#E8E1D3] hover:border-[#C3A463]'
              }`}
            >
              ₹{amt.toLocaleString('en-IN')}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openEnquiry}
          className="glass-btn-gold w-full min-h-[48px] rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          Enquire for ₹{selectedAmount.toLocaleString('en-IN')} Voucher
        </button>
      </div>
    </div>
  );
}
