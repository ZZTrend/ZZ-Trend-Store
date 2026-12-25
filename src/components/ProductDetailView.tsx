import {useEffect, useState} from 'react';
import {ArrowLeft, Check, MessageCircle, Minus, Plus, Truck} from 'lucide-react';
import {launchWhatsAppWithMessage} from '../services/storeSettingsService';
import type {Product, ProductVariant} from '../types/store';
import {buildProductOrderMessage, formatAzn} from '../utils/format';
import {ProductCard} from './ProductCard';
import {SafeImage} from './SafeImage';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  onBack: () => void;
  onSelectProduct: (slug: string) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  onBack,
  onSelectProduct,
  onAddToCart,
}: ProductDetailViewProps) {
  const firstAvailable = product.variants.find((v) => v.stockQty > 0) ?? product.variants[0];
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(firstAvailable?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [isOpeningWa, setIsOpeningWa] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);

  useEffect(() => {
    const nextFirst = product.variants.find((v) => v.stockQty > 0) ?? product.variants[0];
    setSelectedImageIdx(0);
    setSelectedVariantId(nextFirst?.id ?? '');
    setQuantity(1);
    setJustAdded(false);
    setWaError(null);
  }, [product.id]);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const activeImage = product.images[selectedImageIdx] ?? product.images[0];
  const isAvailable = Boolean(selectedVariant && selectedVariant.stockQty > 0);
  const maxQty = selectedVariant ? Math.max(1, selectedVariant.stockQty) : 1;

  const handleAdd = () => {
    if (!selectedVariant || !isAvailable) return;
    onAddToCart(product, selectedVariant, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const handleWhatsAppOrder = async () => {
    setWaError(null);
    setIsOpeningWa(true);
    try {
      const variantLabel = selectedVariant?.label || selectedVariant?.size || 'Standart';
      const message = buildProductOrderMessage({
        productId: product.id,
        titleAz: product.titleAz,
        priceAzn: product.priceAzn,
        variantLabel,
        quantity,
      });
      const result = await launchWhatsAppWithMessage(message);
      if (!result.ok) {
        setWaError(result.error ?? 'WhatsApp sifariş nömrəsi hələ təyin edilməyib.');
      }
    } finally {
      setIsOpeningWa(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-4 sm:px-6 md:pb-16 md:pt-8 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#5C5C56] transition-colors hover:text-[#141413]"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>Kataloqa qayıt</span>
      </button>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10 lg:gap-14">
        {/* Image Gallery */}
        <div className="md:col-span-6 lg:col-span-7">
          <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#ECECE7]">
            <SafeImage
              src={activeImage?.url ?? ''}
              alt={activeImage?.alt ?? product.titleAz}
              objectPosition={activeImage?.objectPosition}
              scale={activeImage?.scale}
              loading="eager"
            />
          </div>

          {product.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((image, index) => {
                const isActive = index === selectedImageIdx;
                return (
                  <button
                    key={`${product.id}-img-${index}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(index)}
                    className={`group flex w-20 shrink-0 flex-col gap-1.5 text-left sm:w-24 ${
                      isActive ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                    }`}
                    aria-label={image.label ?? `Şəkil ${index + 1}`}
                    aria-pressed={isActive}
                  >
                    <span
                      className={`block aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#ECECE7] transition-all ${
                        isActive ? 'ring-2 ring-[#141413] ring-offset-2 ring-offset-[#F9F9F7]' : ''
                      }`}
                    >
                      <SafeImage
                        src={image.url}
                        alt={image.alt}
                        objectPosition={image.objectPosition}
                        scale={image.scale}
                      />
                    </span>
                    {image.label && (
                      <span className="truncate text-[11px] font-medium text-[#5C5C56]">
                        {image.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="md:col-span-6 lg:col-span-5">
          <div className="md:sticky md:top-24">
            <div className="flex items-center gap-2 text-[13px] text-[#5C5C56]">
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {isAvailable
                  ? selectedVariant.stockQty <= 3
                    ? `Stokda son ${selectedVariant.stockQty} ədəd`
                    : 'Stokda mövcuddur'
                  : 'Hal-hazırda bitib'}
              </span>
            </div>

            <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#141413] sm:text-[30px]">
              {product.titleAz}
            </h1>

            <p className="mt-3 text-[22px] font-bold text-[#141413] tabular-nums">
              {formatAzn(product.priceAzn)}
            </p>

            {product.descriptionAz && (
              <p className="mt-5 text-[15px] leading-relaxed text-[#4B4B46]">
                {product.descriptionAz}
              </p>
            )}

            {/* Variant / Size Selector */}
            <div className="mt-7 border-t border-[#E6E6E1] pt-6">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#141413]">Ölçü və variant</span>
                {selectedVariant?.colorName && (
                  <span className="inline-flex items-center gap-2 text-[#5C5C56]">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{backgroundColor: selectedVariant.colorHex}}
                      aria-hidden="true"
                    />
                    <span>{selectedVariant.colorName}</span>
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant?.id;
                  const out = variant.stockQty <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={out}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`min-h-[44px] min-w-[64px] whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                        out
                          ? 'cursor-not-allowed border-[#E6E6E1] bg-[#F1F1EE] text-[#9A9A92] line-through'
                          : isSelected
                            ? 'border-[#141413] bg-[#141413] text-[#F9F9F7]'
                            : 'border-[#D9D9D2] bg-white text-[#141413] hover:border-[#141413]'
                      }`}
                      aria-pressed={isSelected}
                    >
                      {variant.size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Primary CTA */}
            <div className="mt-6 flex items-center gap-3">
              <div className="inline-flex min-h-[48px] items-center rounded-lg border border-[#D9D9D2] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!isAvailable || quantity <= 1}
                  className="flex h-12 w-11 items-center justify-center text-[#141413] disabled:opacity-35"
                  aria-label="Sayı azalt"
                >
                  <Minus className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums text-[#141413]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={!isAvailable || quantity >= maxQty}
                  className="flex h-12 w-11 items-center justify-center text-[#141413] disabled:opacity-35"
                  aria-label="Sayı artır"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!isAvailable}
                className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-3 text-sm font-semibold transition-colors ${
                  !isAvailable
                    ? 'cursor-not-allowed bg-[#D9D9D2] text-[#6D6D66]'
                    : justAdded
                      ? 'bg-[#1E3A34] text-[#F9F9F7]'
                      : 'bg-[#141413] text-[#F9F9F7] hover:bg-[#2A2A27]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                    <span>Səbətə əlavə olundu</span>
                  </>
                ) : isAvailable ? (
                  <span>Səbətə at</span>
                ) : (
                  <span>Stokda yoxdur</span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleWhatsAppOrder}
              disabled={isOpeningWa}
              className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A34] px-4 py-3 text-sm font-semibold text-[#F9F9F7] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{isOpeningWa ? 'Hazırlanır...' : 'WhatsApp ilə sifariş'}</span>
            </button>

            {waError && (
              <p
                role="alert"
                className="mt-2.5 rounded-lg border border-[#E5C6C6] bg-[#FDF6F6] px-3.5 py-2.5 text-xs font-medium text-[#8F2424]"
              >
                {waError}
              </p>
            )}

            {/* Material & Delivery Notes */}
            <div className="mt-7 space-y-4 border-t border-[#E6E6E1] pt-6 text-sm">
              {product.materialAz && (
                <div>
                  <p className="font-semibold text-[#141413]">Material və qulluq</p>
                  <p className="mt-1 text-[#5C5C56]">{product.materialAz}</p>
                </div>
              )}

              <div className="flex items-start gap-2.5 text-[#5C5C56]">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" strokeWidth={1.75} />
                <p>
                  Bakı daxili 80 AZN üzəri pulsuz çatdırılma (əks halda 5 AZN). Regionlara 8 AZN.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 border-t border-[#E6E6E1] pt-10 md:mt-20">
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#141413] sm:text-[22px]">
            Bənzər seçimlər
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-6 lg:grid-cols-3">
            {relatedProducts.slice(0, 3).map((item) => (
              <ProductCard key={item.id} product={item} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar (64px height; Header 56 + BuyBar 64 = 120px <= 15%) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E6E6E1] bg-[#F9F9F7]/95 px-4 py-2.5 backdrop-blur-md pb-safe md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-[#5C5C56]">
              {selectedVariant ? selectedVariant.size : product.categoryName}
            </p>
            <p className="text-base font-bold text-[#141413] tabular-nums">
              {formatAzn(product.priceAzn * quantity)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!isAvailable}
            className={`inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 text-sm font-semibold transition-colors ${
              !isAvailable
                ? 'bg-[#D9D9D2] text-[#6D6D66]'
                : justAdded
                  ? 'bg-[#1E3A34] text-[#F9F9F7]'
                  : 'bg-[#141413] text-[#F9F9F7]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span>Əlavə olundu</span>
              </>
            ) : isAvailable ? (
              <span>Səbətə at</span>
            ) : (
              <span>Bitib</span>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}
