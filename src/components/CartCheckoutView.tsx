import {type FormEvent, useState} from 'react';
import {ArrowLeft, Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2} from 'lucide-react';
import {submitOrder} from '../services/orderService';
import {launchWhatsAppWithMessage} from '../services/storeSettingsService';
import type {CartItem, DeliveryZone, OrderConfirmation, PaymentMethod} from '../types/store';
import {
  buildOrderMessage,
  calculateDeliveryFee,
  formatAzn,
  FREE_DELIVERY_THRESHOLD_BAKU_AZN,
  getDeliveryZoneLabel,
  getPaymentLabel,
} from '../utils/format';
import {SafeImage} from './SafeImage';

interface CartCheckoutViewProps {
  items: CartItem[];
  lastConfirmation: OrderConfirmation | null;
  onUpdateQty: (key: string, nextQty: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOrderConfirmed: (confirmation: OrderConfirmation) => void;
  onBackToCatalog: () => void;
}

export function CartCheckoutView({
  items,
  lastConfirmation,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
  onBackToCatalog,
}: CartCheckoutViewProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('baki');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod_cash');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isOpeningWa, setIsOpeningWa] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);

  const subtotalAzn = items.reduce((sum, item) => sum + item.priceAzn * item.quantity, 0);
  const deliveryFeeAzn = calculateDeliveryFee(subtotalAzn, deliveryZone);
  const totalAzn = subtotalAzn + deliveryFeeAzn;
  const remainingForFreeBaku = Math.max(0, FREE_DELIVERY_THRESHOLD_BAKU_AZN - subtotalAzn);

  const handleWhatsAppLaunch = async (message: string) => {
    setWaError(null);
    setIsOpeningWa(true);
    try {
      const result = await launchWhatsAppWithMessage(message);
      if (!result.ok) {
        setWaError(result.error ?? 'WhatsApp sifariş nömrəsi hələ təyin edilməyib.');
      }
    } finally {
      setIsOpeningWa(false);
    }
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitOrder = async (event: FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (fullName.trim().length < 2) {
      setFormError('Zəhmət olmasa ad və soyadınızı qeyd edin.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setFormError('Zəhmət olmasa düzgün əlaqə nömrəsi daxil edin.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Çatdırılma ünvanını qısa da olsa qeyd edin.');
      return;
    }

    setIsSubmitting(true);
    try {
      const {confirmation} = await submitOrder(
        items,
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          deliveryZone,
          address: address.trim(),
          paymentMethod,
          note: note.trim(),
        },
        'web_form'
      );
      onClearCart();
      onOrderConfirmed(confirmation);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Post-order receipt confirmation view
  if (items.length === 0 && lastConfirmation) {
    const confirmMessage = buildOrderMessage({
      orderCode: lastConfirmation.orderCode,
      items: lastConfirmation.items,
      subtotalAzn: lastConfirmation.subtotalAzn,
      deliveryFeeAzn: lastConfirmation.deliveryFeeAzn,
      totalAzn: lastConfirmation.totalAzn,
      customer: lastConfirmation.customer,
    });

    return (
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-6 sm:px-6 md:pt-12">
        <div className="rounded-2xl border border-[#E6E6E1] bg-white p-6 sm:p-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1E3A34] text-[#F9F9F7]">
            <Check className="h-5 w-5" strokeWidth={2.2} />
          </div>

          <h1 className="mt-4 text-[24px] font-bold tracking-[-0.02em] text-[#141413]">
            Sifarişiniz qəbul olundu
          </h1>
          <p className="mt-1.5 text-sm text-[#5C5C56]">
            Sifariş nömrəsi:{' '}
            <span className="font-semibold text-[#141413] tabular-nums">
              {lastConfirmation.orderCode}
            </span>
          </p>

          <div className="mt-6 space-y-2.5 border-y border-[#E6E6E1] py-5 text-sm">
            {lastConfirmation.items.map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-[#141413]">{item.titleAz}</p>
                  <p className="text-xs text-[#7A7A73]">
                    {item.size} · {item.quantity} ədəd
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-[#141413] tabular-nums">
                  {formatAzn(item.priceAzn * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5C5C56]">
              <span>Bölgə</span>
              <span>{getDeliveryZoneLabel(lastConfirmation.customer.deliveryZone)}</span>
            </div>
            <div className="flex justify-between text-[#5C5C56]">
              <span>Ödəniş</span>
              <span>{getPaymentLabel(lastConfirmation.customer.paymentMethod)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold text-[#141413]">
              <span>Yekun məbləğ</span>
              <span className="tabular-nums">{formatAzn(lastConfirmation.totalAzn)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => handleWhatsAppLaunch(confirmMessage)}
              disabled={isOpeningWa}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E3A34] px-5 py-3 text-sm font-semibold text-[#F9F9F7] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{isOpeningWa ? 'Hazırlanır...' : 'WhatsApp ilə sifariş'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopyText(confirmMessage)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#D9D9D2] bg-white px-5 py-3 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#F4F4F0]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>Mətni kopyala</span>
                </>
              )}
            </button>
          </div>

          {waError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-[#E5C6C6] bg-[#FDF6F6] px-3.5 py-2.5 text-xs font-medium text-[#8F2424]"
            >
              {waError}
            </p>
          )}

          <button
            type="button"
            onClick={onBackToCatalog}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#5C5C56] hover:text-[#141413]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Vitrinə qayıt</span>
          </button>
        </div>
      </main>
    );
  }

  // Empty cart state
  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-12 text-center sm:px-6 md:pt-20">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECECE7] text-[#5C5C56]">
          <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <h1 className="mt-5 text-[22px] font-bold tracking-[-0.02em] text-[#141413]">
          Səbətiniz boşdur
        </h1>
        <p className="mt-2 text-sm text-[#5C5C56]">
          Bəyəndiyiniz məhsulları seçib ölçüsünü qeyd edərək səbətə əlavə edin.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mt-6 min-h-[48px] rounded-lg bg-[#141413] px-6 py-3 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2A2A27]"
        >
          Kolleksiyaya bax
        </button>
      </main>
    );
  }

  const liveWhatsAppMessage = buildOrderMessage({
    items,
    subtotalAzn,
    deliveryFeeAzn,
    totalAzn,
    customer: {
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      deliveryZone,
      address: address.trim() || undefined,
      paymentMethod,
      note: note.trim() || undefined,
    },
  });

  return (
    <main className="mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-6 md:pb-16 md:pt-8 lg:px-8">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="mb-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#5C5C56] transition-colors hover:text-[#141413]"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>Alış-verişə davam et</span>
      </button>

      <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#141413] sm:text-[30px]">
        Səbət və sifariş
      </h1>

      <div className="mt-7 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Cart Items */}
        <section className="lg:col-span-7" aria-label="Səbətdəki məhsullar">
          <div className="divide-y divide-[#E6E6E1] border-y border-[#E6E6E1]">
            {items.map((item) => (
              <div key={item.key} className="flex gap-4 py-5">
                <div className="h-28 w-22 shrink-0 overflow-hidden rounded-xl bg-[#ECECE7] sm:h-32 sm:w-24">
                  <SafeImage src={item.imageUrl} alt={item.titleAz} />
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#7A7A73]">{item.categoryName}</p>
                      <h2 className="truncate text-[15px] font-semibold text-[#141413]">
                        {item.titleAz}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#5C5C56]">
                        {item.colorName ? `${item.colorName} · ` : ''}Ölçü: {item.size}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#7A7A73] transition-colors hover:bg-[#ECECE7] hover:text-[#141413]"
                      aria-label={`${item.titleAz} məhsulunu sil`}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <div className="inline-flex h-10 items-center rounded-lg border border-[#D9D9D2] bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                        className="flex h-10 w-10 items-center justify-center text-[#141413]"
                        aria-label="Sayı azalt"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums text-[#141413]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, Math.min(item.maxStock, item.quantity + 1))}
                        disabled={item.quantity >= item.maxStock}
                        className="flex h-10 w-10 items-center justify-center text-[#141413] disabled:opacity-35"
                        aria-label="Sayı artır"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>

                    <p className="text-[15px] font-bold text-[#141413] tabular-nums">
                      {formatAzn(item.priceAzn * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {deliveryZone === 'baki' && remainingForFreeBaku > 0 && (
            <p className="mt-4 text-sm text-[#5C5C56]">
              Bakı daxili pulsuz çatdırılma üçün daha{' '}
              <span className="font-semibold text-[#141413] tabular-nums">
                {formatAzn(remainingForFreeBaku)}
              </span>{' '}
              məhsul əlavə edə bilərsiniz.
            </p>
          )}
        </section>

        {/* Right: Order Summary & Checkout Form */}
        <section className="lg:col-span-5" aria-label="Sifariş formu">
          <div className="rounded-2xl border border-[#E6E6E1] bg-white p-5 sm:p-6">
            <h2 className="text-[18px] font-bold text-[#141413]">Çatdırılma məlumatları</h2>

            <form onSubmit={handleSubmitOrder} className="mt-5 space-y-4">
              <div>
                <label htmlFor="order-name" className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">
                  Ad Soyad
                </label>
                <input
                  id="order-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Məs: Aysel Məmmədova"
                  className="min-h-[44px] w-full rounded-lg border border-[#D9D9D2] bg-[#F9F9F7] px-3.5 text-sm text-[#141413] placeholder:text-[#8A8A82] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="order-phone" className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">
                  Telefon nömrəsi
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="050 123 45 67"
                  className="min-h-[44px] w-full rounded-lg border border-[#D9D9D2] bg-[#F9F9F7] px-3.5 text-sm text-[#141413] placeholder:text-[#8A8A82] focus:border-[#141413] focus:bg-white focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">Çatdırılma bölgəsi</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('baki')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      deliveryZone === 'baki'
                        ? 'border-[#141413] bg-[#141413] text-[#F9F9F7]'
                        : 'border-[#D9D9D2] bg-[#F9F9F7] text-[#3F3F3A]'
                    }`}
                  >
                    Bakı daxili
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('region')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      deliveryZone === 'region'
                        ? 'border-[#141413] bg-[#141413] text-[#F9F9F7]'
                        : 'border-[#D9D9D2] bg-[#F9F9F7] text-[#3F3F3A]'
                    }`}
                  >
                    Regionlar
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="order-address" className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">
                  Ünvan
                </label>
                <input
                  id="order-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rayon, küçə, bina / metro yaxınlığı"
                  className="min-h-[44px] w-full rounded-lg border border-[#D9D9D2] bg-[#F9F9F7] px-3.5 text-sm text-[#141413] placeholder:text-[#8A8A82] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">Ödəniş üsulu</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod_cash')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      paymentMethod === 'cod_cash'
                        ? 'border-[#141413] bg-[#141413] text-[#F9F9F7]'
                        : 'border-[#D9D9D2] bg-[#F9F9F7] text-[#3F3F3A]'
                    }`}
                  >
                    Qapıda nağd
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_transfer')}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      paymentMethod === 'card_transfer'
                        ? 'border-[#141413] bg-[#141413] text-[#F9F9F7]'
                        : 'border-[#D9D9D2] bg-[#F9F9F7] text-[#3F3F3A]'
                    }`}
                  >
                    Kartla köçürmə
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="order-note" className="mb-1.5 block text-xs font-semibold text-[#3F3F3A]">
                  Qeyd (istəyə bağlı)
                </label>
                <textarea
                  id="order-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Çatdırılma saatı və ya əlavə qeyd..."
                  className="w-full rounded-lg border border-[#D9D9D2] bg-[#F9F9F7] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A8A82] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>

              {formError && (
                <p role="alert" className="rounded-lg bg-[#FDF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                  {formError}
                </p>
              )}

              {/* Totals */}
              <div className="space-y-2 border-t border-[#E6E6E1] pt-4 text-sm">
                <div className="flex justify-between text-[#5C5C56]">
                  <span>Məhsullar</span>
                  <span className="tabular-nums">{formatAzn(subtotalAzn)}</span>
                </div>
                <div className="flex justify-between text-[#5C5C56]">
                  <span>Çatdırılma ({getDeliveryZoneLabel(deliveryZone)})</span>
                  <span className="tabular-nums">
                    {deliveryFeeAzn === 0 ? 'Pulsuz' : formatAzn(deliveryFeeAzn)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-[17px] font-bold text-[#141413]">
                  <span>Cəmi</span>
                  <span className="tabular-nums">{formatAzn(totalAzn)}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[48px] w-full rounded-lg bg-[#141413] px-5 py-3 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2A2A27] disabled:opacity-60"
                >
                  {isSubmitting ? 'Sifariş göndərilir...' : 'Sifarişi rəsmiləşdir'}
                </button>

                <button
                  type="button"
                  onClick={() => handleWhatsAppLaunch(liveWhatsAppMessage)}
                  disabled={isOpeningWa}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A34] px-5 py-3 text-sm font-semibold text-[#F9F9F7] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{isOpeningWa ? 'Hazırlanır...' : 'WhatsApp ilə sifariş'}</span>
                </button>

                {waError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#E5C6C6] bg-[#FDF6F6] px-3.5 py-2.5 text-xs font-medium text-[#8F2424]"
                  >
                    {waError}
                  </p>
                )}
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
