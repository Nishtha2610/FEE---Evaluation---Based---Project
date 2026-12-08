// ==========================================
// CHRISTMAS & NEW YEAR SANTA GIFTS & COUPONS
// ==========================================

export const SANTA_GIFT_CATALOG = [
  {
    id: 'gift-5pct',
    code: 'SANTA5',
    title: '5% OFF on Your Order',
    shortBadge: '5% OFF',
    emoji: '🎄',
    type: 'percent',
    value: 5,
    minOrder: 0,
    validTill: '31st Dec 2026',
    terms: [
      'Redeemable on ANY order amount (no minimum order required).',
      'Valid for dine-in table orders till 31st Dec 2026.',
      'Only one promotional coupon can be applied per table bill.'
    ]
  },
  {
    id: 'gift-10pct',
    code: 'ROYAL10',
    title: '10% OFF on Next Order',
    shortBadge: '10% OFF',
    emoji: '🎁',
    type: 'percent',
    value: 10,
    minOrder: 500,
    validTill: '31st Dec 2026',
    terms: [
      'Valid on orders of ₹500 and above (excluding GST & service charge).',
      'Valid till 31st Dec 2026 across all cuisines.',
      'Cannot be clubbed with another discount coupon.'
    ]
  },
  {
    id: 'gift-25pct',
    code: 'FEAST25',
    title: '25% OFF on Next Order',
    shortBadge: '25% OFF',
    emoji: '✨',
    type: 'percent',
    value: 25,
    minOrder: 500,
    validTill: '31st Dec 2026',
    terms: [
      'Valid on orders of ₹500 and above.',
      'Valid till 31st Dec 2026 for registered Queen’s Kitchen guests.',
      'Redeemable once per table billing cycle.'
    ]
  },
  {
    id: 'gift-30pct',
    code: 'QUEEN30',
    title: '30% OFF Royal Feast',
    shortBadge: '30% OFF',
    emoji: '👑',
    type: 'percent',
    value: 30,
    minOrder: 500,
    validTill: '31st Dec 2026',
    terms: [
      'Valid on orders of ₹500 and above.',
      'Valid till 31st Dec 2026 for dine-in orders.',
      'Apply coupon code at billing before completing payment.'
    ]
  },
  {
    id: 'gift-dessert',
    code: 'FREEDESSERT',
    title: 'Free Dessert on Us!',
    shortBadge: 'FREE DESSERT',
    emoji: '🍨',
    type: 'flat',
    value: 150,
    minOrder: 1000,
    validTill: '31st Dec 2026',
    terms: [
      'T&C Applies: Valid on orders of ₹1,000 and above.',
      'Grants up to ₹150 instant dessert credit on your table bill.',
      'Valid till 31st Dec 2026.'
    ]
  },
  {
    id: 'gift-drinks',
    code: 'FREEDRINKS',
    title: 'Free Drinks on Us!',
    shortBadge: 'FREE DRINKS',
    emoji: '🍹',
    type: 'flat',
    value: 300,
    minOrder: 4500,
    validTill: '31st Dec 2026',
    terms: [
      'T&C Applies: Valid on grand orders of ₹4,500 and above.',
      'Grants up to ₹300 instant beverage credit on your table bill.',
      'Valid till 31st Dec 2026.'
    ]
  }
];

function getUserStorageKey(activeGuest) {
  const id = activeGuest?.phone || activeGuest?.name || 'guest_visitor';
  return `qk_santa_coupons_${String(id).toLowerCase().replace(/\s+/g, '_')}`;
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Retrieves all Santa coupons won by the current user.
 */
export function getUserWonCoupons(activeGuest) {
  try {
    const raw = localStorage.getItem(getUserStorageKey(activeGuest));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Unlocks a distinct Santa gift for the current user (different users get different gifts),
 * saves it to their Coupons & Gifts wallet, and returns { gift, isNew }.
 */
export function claimSantaGiftForUser(activeGuest) {
  const existing = getUserWonCoupons(activeGuest);
  if (existing.length > 0) {
    return { gift: existing[0], allCoupons: existing, isNew: false };
  }

  const identitySeed = activeGuest?.phone || activeGuest?.name || String(Date.now());
  const index = hashString(String(identitySeed)) % SANTA_GIFT_CATALOG.length;
  const chosenGift = {
    ...SANTA_GIFT_CATALOG[index],
    wonAt: Date.now()
  };

  const updated = [chosenGift];
  try {
    localStorage.setItem(getUserStorageKey(activeGuest), JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save Santa gift:', err);
  }

  return { gift: chosenGift, allCoupons: updated, isNew: true };
}

/**
 * Validates a pasted coupon code against subtotal & T&C rules.
 */
export function validateAndCalculateCoupon(rawCode, subtotal) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, coupon: null, error: 'Please enter a coupon code.' };
  }

  const coupon = SANTA_GIFT_CATALOG.find((c) => c.code === code);
  if (!coupon) {
    return { valid: false, discountAmount: 0, coupon: null, error: `Invalid coupon "${code}".` };
  }

  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      coupon,
      error: `${coupon.code} requires a minimum order of ₹${coupon.minOrder} (current subtotal ₹${subtotal}).`
    };
  }

  let discountAmount = 0;
  if (coupon.type === 'percent') {
    discountAmount = Math.round((subtotal * coupon.value) / 100);
  } else {
    discountAmount = Math.min(subtotal, coupon.value);
  }

  return { valid: true, discountAmount, coupon, error: '' };
}
