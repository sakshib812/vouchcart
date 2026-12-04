module.exports = {
  eyebrow: 'Curated Catalog · Direct Enquiries',
  headline: 'Everyday Services, All in One Place',
  subline: 'Explore smartphones, digital gift cards, and essential utility bill payments with direct support.',
  tiles: [
    {
      id: 'mobile-phones',
      num: '01',
      title: 'Mobile Phones',
      description: 'Flagship and everyday 5G smartphones across top brands with live stock.',
      href: '/mobile',
      image: '/images/hero/mobile-phones.jpg',
      alt: 'Smartphones from Apple, Samsung, OnePlus, Vivo, Oppo, Realme, and Xiaomi',
      chips: [
        { label: 'Apple', href: '/mobile' },
        { label: 'Samsung', href: '/mobile' },
        { label: 'OnePlus', href: '/mobile' }
      ]
    },
    {
      id: 'gift-cards',
      num: '02',
      title: 'Gift Cards & Vouchers',
      description: 'Digital brand vouchers for shopping, dining, and entertainment.',
      href: '/gift-cards',
      image: '/images/hero/gift-cards.jpg',
      alt: 'Digital gift cards and vouchers for Amazon, Flipkart, Zomato, and more',
      chips: [
        { label: 'Amazon', href: '/gift-cards' },
        { label: 'Flipkart', href: '/gift-cards' },
        { label: 'Zomato', href: '/gift-cards' }
      ]
    },
    {
      id: 'utility-bills',
      num: '03',
      title: 'Utility Bill Payments',
      description: 'Fast assistance for electricity, water, gas, and mobile recharges.',
      href: '#services',
      image: '/images/hero/utility-bills.jpg',
      alt: 'Utility bill payments for electricity, water, gas, and DTH or mobile recharge',
      chips: [
        { label: 'Electricity', href: '#services' },
        { label: 'Water', href: '#services' },
        { label: 'Gas', href: '#services' },
        { label: 'DTH / Mobile', href: '#services' }
      ]
    }
  ],
  quickAccess: [
    { label: 'Mobile Phones', href: '/mobile', icon: 'phone' },
    { label: 'Electricity', href: '#services', icon: 'bolt' },
    { label: 'Mobile Recharge', href: '#services', icon: 'phone' },
    { label: 'DTH', href: '#services', icon: 'tv' },
    { label: 'Amazon Card', href: '/gift-cards', icon: 'card' },
    { label: 'Flipkart Card', href: '/gift-cards', icon: 'card' }
  ]
};
