import type {Product} from '../types/store';
import {formatAzn} from '../utils/format';
import {SafeImage} from './SafeImage';

interface ProductCardProps {
  product: Product;
  onSelect: (slug: string) => void;
}

export function ProductCard({product, onSelect}: ProductCardProps) {
  const coverImage = product.images[0];
  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQty, 0);
  const isOutOfStock = product.stockStatus === 'out_of_stock' || totalStock === 0;
  const isLowStock = !isOutOfStock && (product.stockStatus === 'low_stock' || totalStock <= 5);

  return (
    <article className="group flex h-full flex-col">
      <button
        type="button"
        onClick={() => onSelect(product.slug)}
        className="flex h-full w-full flex-col text-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.99]"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#ECECE7]">
          <SafeImage
            src={coverImage?.url ?? ''}
            alt={coverImage?.alt ?? product.titleAz}
            className="group-hover:scale-[1.03]"
          />
        </div>

        <div className="mt-3 flex flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[12px] text-[#7A7A73]">
            <span>{product.categoryName}</span>
            {isOutOfStock && (
              <>
                <span aria-hidden="true">·</span>
                <span>Bitib</span>
              </>
            )}
            {isLowStock && (
              <>
                <span aria-hidden="true">·</span>
                <span>Say məhduddur</span>
              </>
            )}
          </div>

          <h3 className="text-[14px] font-semibold leading-snug text-[#141413] sm:text-[15px]">
            {product.titleAz}
          </h3>

          <p className="mt-auto pt-1 text-[14px] font-semibold text-[#141413] tabular-nums sm:text-[15px]">
            {formatAzn(product.priceAzn)}
          </p>
        </div>
      </button>
    </article>
  );
}
