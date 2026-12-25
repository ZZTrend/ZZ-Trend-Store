import {ShoppingBag} from 'lucide-react';
import type {Category} from '../types/store';
import {BrandMark} from './BrandMark';

interface HeaderProps {
  categories: Category[];
  activeCategory: string;
  cartCount: number;
  currentView: 'home' | 'product' | 'cart';
  onGoHome: (categorySlug?: string) => void;
  onGoCart: () => void;
}

export function Header({
  categories,
  activeCategory,
  cartCount,
  currentView,
  onGoHome,
  onGoCart,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E6E6E1] bg-[#F9F9F7]/95 backdrop-blur-md md:h-16">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onGoHome('all')}
          className="flex min-h-[44px] items-center whitespace-nowrap shrink-0 text-[#141413] transition-opacity hover:opacity-75"
          aria-label="ZZ Trend ana səhifə"
        >
          <BrandMark />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Kateqoriyalar" className="hidden items-center gap-7 md:flex">
          <button
            type="button"
            onClick={() => onGoHome('all')}
            className={`whitespace-nowrap shrink-0 border-b py-1 text-sm font-medium transition-colors ${
              currentView === 'home' && activeCategory === 'all'
                ? 'border-[#141413] text-[#141413]'
                : 'border-transparent text-[#5C5C56] hover:text-[#141413]'
            }`}
          >
            Hamısı
          </button>
          {categories.slice(0, 4).map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onGoHome(category.slug)}
              className={`whitespace-nowrap shrink-0 border-b py-1 text-sm font-medium transition-colors ${
                currentView === 'home' && activeCategory === category.slug
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#5C5C56] hover:text-[#141413]'
              }`}
            >
              {category.nameAz}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onGoCart}
            className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              currentView === 'cart'
                ? 'bg-[#141413] text-[#F9F9F7]'
                : 'bg-[#141413] text-[#F9F9F7] hover:bg-[#2A2A28]'
            }`}
            aria-label={`Səbət, ${cartCount} məhsul`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Səbət</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-[#F9F9F7]/90">({cartCount})</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
