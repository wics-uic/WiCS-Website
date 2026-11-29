
import tshirt from '../assets/merch/tshirt.png';
import keychain from '../assets/merch/keychain.png';
import crewneck from '../assets/merch/crewneck.png';

export const products = {
  tshirt: {
    name: 'Short Sleeve T-shirt',
    price: 15,
    image: tshirt.src,
    sizes: ['S', 'M', 'L', 'XL'],
  },
  keychain: {
    name: 'WiCS Keychain',
    price: 3,
    image: keychain.src,
    sizes: [] as string[],
  },
  crewneck: {
    name: 'Long Sleeve Crewneck',
    price: 25,
    image: crewneck.src,
    sizes: ['S', 'M', 'L', 'XL'],
  },
};

export type ProductId = string;

export interface CartProductInfo {
  id: ProductId;
  name: string;
  price: number;
  image: string;
  sizes?: string[];
  isWearable?: boolean;
}

export interface CartItem {
  id: ProductId;
  name: string;
  price: number;
  image: string;
  size: string | null;
  quantity: number;
  isWearable?: boolean;
}

const CART_KEY = 'wics-cart';

function getLegacyProduct(id: string) {
  return products[id as keyof typeof products];
}

export function getCart(): CartItem[] {
  try {
    const saved = localStorage.getItem(CART_KEY);
    if (!saved) return [];

    const data: unknown = JSON.parse(saved);
    if (!Array.isArray(data)) return [];

    const normalized: CartItem[] = [];

    for (const raw of data) {
      if (!raw || typeof raw !== 'object') continue;

      const item = raw as Record<string, unknown>;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      const quantity = item.quantity;

      if (!id || typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity <= 0) {
        continue;
      }

      const legacy = getLegacyProduct(id);
      const name =
        typeof item.name === 'string' && item.name.trim()
          ? item.name.trim()
          : legacy?.name ?? '';
      const price =
        typeof item.price === 'number' && Number.isFinite(item.price)
          ? item.price
          : legacy?.price;
      const image =
        typeof item.image === 'string'
          ? item.image
          : legacy?.image ?? '';
      const size =
        typeof item.size === 'string' && item.size.trim()
          ? item.size.trim()
          : null;

      const isWearable =
        typeof item.isWearable === 'boolean'
          ? item.isWearable
          : legacy
            ? legacy.sizes.length > 0
            : Boolean(size);

      if (!name || typeof price !== 'number' || !Number.isFinite(price)) {
        continue;
      }

      normalized.push({
        id,
        name,
        price,
        image,
        size,
        quantity,
        isWearable,
      });
    }

    return normalized;
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  document.dispatchEvent(new Event('wics-cart-updated'));
}

export function addToCart(
  productOrId: ProductId | CartProductInfo,
  size: string | null = null
): void {
  let id: string;
  let name: string;
  let price: number;
  let image: string;
  let sizes: string[];
  let isWearable: boolean;

  if (typeof productOrId === 'string') {
    const legacy = getLegacyProduct(productOrId);
    if (!legacy) return;
    id = productOrId;
    name = legacy.name;
    price = legacy.price;
    image = legacy.image;
    sizes = legacy.sizes;
    isWearable = legacy.sizes.length > 0;
  } else {
    id = productOrId.id.trim();
    name = productOrId.name.trim();
    price = productOrId.price;
    image = productOrId.image ?? '';
    sizes = productOrId.sizes ?? [];
    isWearable = productOrId.isWearable ?? sizes.length > 0;
    if (!id || !name || !Number.isFinite(price)) return;
  }

  if (sizes.length > 0 && !sizes.includes(size ?? '')) {
    return;
  }

  const normalizedSize = sizes.length === 0 ? null : size;
  const cart = getCart();

  const existing = cart.find(
    (item) => item.id === id && item.size === normalizedSize
  );

  if (existing) {
    existing.quantity += 1;
    existing.name = name;
    existing.price = price;
    existing.image = image;
    existing.isWearable = isWearable;
  } else {
    cart.push({
      id,
      name,
      price,
      image,
      size: normalizedSize,
      quantity: 1,
      isWearable,
    });
  }

  saveCart(cart);
}

export function clearCart(): void {
  localStorage.removeItem(CART_KEY);
  document.dispatchEvent(new Event('wics-cart-updated'));
}

export function changeQuantity(
  id: ProductId,
  size: string | null,
  change: number
): void {
  const cart = getCart();

  const item = cart.find(
    item => item.id === id && item.size === size
  );

  if (!item) return;

  item.quantity = Math.max(1, item.quantity + change);
  saveCart(cart);
}

export function removeFromCart(
  id: ProductId,
  size: string | null
): void {
  const cart = getCart().filter(
    item => !(item.id === id && item.size === size)
  );

  saveCart(cart);
}
