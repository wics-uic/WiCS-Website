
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

      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const price = item.price;
      const image = typeof item.image === 'string' ? item.image : '';
      const size =
        typeof item.size === 'string' && item.size.trim()
          ? item.size.trim()
          : null;
      const isWearable =
        typeof item.isWearable === 'boolean' ? item.isWearable : Boolean(size);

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
  product: CartProductInfo,
  size: string | null = null
): void {
  const id = product.id.trim();
  const name = product.name.trim();
  const price = product.price;
  const image = product.image ?? '';
  const sizes = product.sizes ?? [];
  const isWearable = product.isWearable ?? sizes.length > 0;

  if (!id || !name || !Number.isFinite(price)) return;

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
