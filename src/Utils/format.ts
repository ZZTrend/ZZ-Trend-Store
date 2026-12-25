import type {CartItem, DeliveryZone, OrderCustomerInput, PaymentMethod} from '../types/store';

export const FREE_DELIVERY_THRESHOLD_BAKU_AZN = 80;
export const DELIVERY_FEE_BAKU_AZN = 5;
export const DELIVERY_FEE_REGION_AZN = 8;

/**
 * Qiyməti yalnız AZN formatında göstərir (məs: 45 AZN, 45.50 AZN).
 */
export function formatAzn(value: number): string {
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  const rounded = Math.round(safeValue * 100) / 100;
  const formatted = Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2);
  return `${formatted} AZN`;
}

export function calculateDeliveryFee(subtotalAzn: number, zone: DeliveryZone): number {
  if (subtotalAzn <= 0) return 0;
  if (zone === 'baki') {
    return subtotalAzn >= FREE_DELIVERY_THRESHOLD_BAKU_AZN ? 0 : DELIVERY_FEE_BAKU_AZN;
  }
  return DELIVERY_FEE_REGION_AZN;
}

export function getPaymentLabel(method: PaymentMethod): string {
  return method === 'cod_cash' ? 'Qapıda nağd ödəniş' : 'Kartla köçürmə';
}

export function getDeliveryZoneLabel(zone: DeliveryZone): string {
  return zone === 'baki' ? 'Bakı daxili' : 'Regionlar (poçt / kuryer)';
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ZZ-${num}`;
}

/**
 * Məhsul detal səhifəsi üçün WhatsApp sifariş mesajı:
 * məhsul adı, qiyməti, ölçü/variant, say və məhsul ID-si.
 */
export function buildProductOrderMessage(params: {
  productId: string;
  titleAz: string;
  priceAzn: number;
  variantLabel: string;
  quantity: number;
}): string {
  const lines: string[] = [
    'Salam! ZZ Trend üzərindən sifariş vermək istəyirəm:',
    '',
    `Məhsul: ${params.titleAz}`,
    `Qiymət: ${formatAzn(params.priceAzn)}`,
    `Ölçü/variant: ${params.variantLabel || 'Standart'}`,
    `Say: ${params.quantity} ədəd`,
    `Məhsul ID: ${params.productId}`,
  ];

  if (params.quantity > 1) {
    lines.push(`Ümumi məbləğ: ${formatAzn(params.priceAzn * params.quantity)}`);
  }

  return lines.join('\n');
}

/**
 * Səbət üçün WhatsApp sifariş mesajı:
 * bütün məhsullar, ölçülər, saylar, qiymətlər və ümumi məbləğ.
 */
export function buildOrderMessage(params: {
  orderCode?: string;
  items: CartItem[];
  subtotalAzn: number;
  deliveryFeeAzn: number;
  totalAzn: number;
  customer?: Partial<OrderCustomerInput>;
}): string {
  const lines: string[] = [];
  lines.push(
    params.orderCode
      ? `Salam! ZZ Trend sifarişim (${params.orderCode}):`
      : 'Salam! ZZ Trend üzərindən sifariş vermək istəyirəm:'
  );
  lines.push('');

  params.items.forEach((item, index) => {
    const variantDetails = [item.colorName, item.size].filter(Boolean).join(', ');
    const lineTotal = item.priceAzn * item.quantity;
    lines.push(
      `${index + 1}. ${item.titleAz}${variantDetails ? ` (${variantDetails})` : ''} — ${item.quantity} ədəd × ${formatAzn(item.priceAzn)} = ${formatAzn(lineTotal)} [ID: ${item.productId}]`
    );
  });

  lines.push('');
  lines.push(`Məhsullar: ${formatAzn(params.subtotalAzn)}`);
  lines.push(`Çatdırılma: ${params.deliveryFeeAzn === 0 ? 'Pulsuz' : formatAzn(params.deliveryFeeAzn)}`);
  lines.push(`Ümumi məbləğ: ${formatAzn(params.totalAzn)}`);

  if (params.customer) {
    const {fullName, phone, deliveryZone, address, paymentMethod, note} = params.customer;
    if (fullName || phone || address) {
      lines.push('');
      if (fullName) lines.push(`Ad Soyad: ${fullName}`);
      if (phone) lines.push(`Telefon: ${phone}`);
      if (deliveryZone) lines.push(`Bölgə: ${getDeliveryZoneLabel(deliveryZone)}`);
      if (address) lines.push(`Ünvan: ${address}`);
      if (paymentMethod) lines.push(`Ödəniş: ${getPaymentLabel(paymentMethod)}`);
      if (note) lines.push(`Qeyd: ${note}`);
    }
  }

  return lines.join('\n');
}
