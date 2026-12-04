import businessData from './business.json';
import phonesData from './phones.json';
import servicesData from './services.json';
import vouchersData from './vouchers.json';
import mobileBrandsData from './mobileBrands.json';
import giftCardsData from './giftCards.json';
import giftCardCategoriesData from './giftCardCategories.json';

export interface PhoneVariant {
  storage: string;
  ram: string;
}

export interface Phone {
  id: string;
  slug: string;
  brand: string;
  model: string;
  is5G: boolean;
  image: string;
  images?: string[];
  variants: PhoneVariant[];
}

export interface GiftCard {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  image: string;
  voucherImage?: string;
  aspectRatio?: number;
  amounts: number[];
}

export interface GiftCardCategory {
  id: string;
  slug: string;
  title: string;
}

export interface UtilityService {
  id: string;
  title: string;
  category: string;
  icon: string;
  badge: string;
  description: string;
  popularBillers: string[];
  requiredFields: {
    label: string;
    name: string;
    type: string;
    placeholder: string;
  }[];
  turnaround: string;
}

export interface MobileBrand {
  id: string;
  name: string;
  tagline: string;
  popularModels: string[];
  perk: string;
  letter: string;
  svg: string;
}

export const business = businessData;
export const phones = phonesData as Phone[];
export const services = servicesData as UtilityService[];
export const vouchers = vouchersData;
export const mobileBrands = mobileBrandsData as MobileBrand[];
export const giftCards = giftCardsData as GiftCard[];
export const giftCardCategories = giftCardCategoriesData as GiftCardCategory[];

export function getAddressLines(): string[] {
  const addr = business.address;
  const parts: string[] = [];
  if (addr.line1?.trim()) parts.push(addr.line1.trim());
  if (addr.line2?.trim()) parts.push(addr.line2.trim());
  if (addr.area?.trim()) parts.push(addr.area.trim());
  const region = [addr.city, addr.state].map((s) => s?.trim()).filter(Boolean).join(', ');
  const postal = addr.postalCode?.trim();
  if (region || postal) {
    parts.push(`${region}${postal ? (region ? ` – ${postal}` : postal) : ''}`);
  }
  return parts;
}
