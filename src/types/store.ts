export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type DeliveryZone = 'baki' | 'region';

export type PaymentMethod = 'cod_cash' | 'card_transfer';

export interface Category {
  id: string;
  slug: string;
  nameAz: string;
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  alt: string;
  /** Optional CSS focal framing for secondary studio detail views */
  objectPosition?: string;
  scale?: number;
  label?: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  colorName: string;
  colorHex: string;
  size: string;
  stockQty: number;
}

/**
 * Müştəri vitrininə ötürülən ictimai məhsul modeli.
 * Yalnız satış məlumatları saxlanılır.
 */
export interface Product {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  titleAz: string;
  descriptionAz: string;
  materialAz: string;
  priceAzn: number;
  images: ProductImage[];
  variants: ProductVariant[];
  isFeatured: boolean;
  stockStatus: StockStatus;
  sortOrder: number;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  titleAz: string;
  categoryName: string;
  priceAzn: number;
  imageUrl: string;
  variantId: string;
  variantLabel: string;
  size: string;
  colorName: string;
  quantity: number;
  maxStock: number;
}

export interface OrderCustomerInput {
  fullName: string;
  phone: string;
  deliveryZone: DeliveryZone;
  address: string;
  paymentMethod: PaymentMethod;
  note: string;
}

export interface OrderConfirmation {
  orderCode: string;
  createdAt: string;
  customer: OrderCustomerInput;
  items: CartItem[];
  subtotalAzn: number;
  deliveryFeeAzn: number;
  totalAzn: number;
  channel: 'web_form' | 'whatsapp';
}
