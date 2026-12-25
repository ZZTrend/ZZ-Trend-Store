import {getSupabaseClient} from '../lib/supabaseClient';
import type {CartItem, OrderConfirmation, OrderCustomerInput} from '../types/store';
import {calculateDeliveryFee, generateOrderCode} from '../utils/format';

export interface SubmitOrderResult {
  confirmation: OrderConfirmation;
  savedRemotely: boolean;
}

/**
 * Sifarişi yalnız Supabase ("Zztrend") orders cədvəlinə INSERT icazəsi ilə göndərir.
 * localStorage fallback yoxdur.
 */
export async function submitOrder(
  items: CartItem[],
  customer: OrderCustomerInput,
  channel: 'web_form' | 'whatsapp' = 'web_form'
): Promise<SubmitOrderResult> {
  const orderCode = generateOrderCode();
  const subtotalAzn = items.reduce((sum, item) => sum + item.priceAzn * item.quantity, 0);
  const deliveryFeeAzn = calculateDeliveryFee(subtotalAzn, customer.deliveryZone);
  const totalAzn = subtotalAzn + deliveryFeeAzn;

  const confirmation: OrderConfirmation = {
    orderCode,
    createdAt: new Date().toISOString(),
    customer,
    items,
    subtotalAzn,
    deliveryFeeAzn,
    totalAzn,
    channel,
  };

  const client = getSupabaseClient();
  if (!client) {
    return {confirmation, savedRemotely: false};
  }

  try {
    const publicItemsPayload = items.map((item) => ({
      product_id: item.productId,
      title_az: item.titleAz,
      variant_label: item.variantLabel,
      size: item.size,
      color_name: item.colorName,
      unit_price_azn: item.priceAzn,
      quantity: item.quantity,
      line_total_azn: item.priceAzn * item.quantity,
    }));

    const {error} = await client.from('orders').insert({
      order_code: orderCode,
      customer_name: customer.fullName.trim(),
      customer_phone: customer.phone.trim(),
      delivery_zone: customer.deliveryZone,
      address: customer.address.trim(),
      payment_method: customer.paymentMethod,
      note: customer.note.trim(),
      subtotal_azn: subtotalAzn,
      delivery_fee_azn: deliveryFeeAzn,
      total_azn: totalAzn,
      items: publicItemsPayload,
      channel,
    });

    return {confirmation, savedRemotely: !error};
  } catch {
    return {confirmation, savedRemotely: false};
  }
}
