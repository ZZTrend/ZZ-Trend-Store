import {Home, Search, ShoppingBag} from 'lucide-react';

interface MobileBottomNavProps {
  currentView: 'home' | 'product' | 'cart';
  cartCount: number;
  onGoHome: () => void;
  onFocusSearch: () => void;
  onGoCart: () => void;
}

/**
 * Mobil ekranlarda (<768px) baş barmaq zonasında sabit naviqasiya.
 * Hündürlük: 56px (header 56px ilə birlikdə toplam <= 15% ekran hündürlüyü).
 */
export function MobileBottomNav({
  currentView,
  cartCount,
  onGoHome,
  onFocusSearch,
  onGoCart,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobil naviqasiya"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E6E6E1] bg-[#F9F9F7]/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-14 grid-cols-3">
        <button
          type="button"
          onClick={onGoHome}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            currentView === 'home' ? 'text-[#141413]' : 'text-[#6D6D66]'
          }`}
        >
          <Home className="h-[19px] w-[19px]" strokeWidth={currentView === 'home' ? 2.2 : 1.75} />
          <span className="whitespace-nowrap">Vitrin</span>
        </button>

        <button
          type="button"
          onClick={onFocusSearch}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#6D6D66] transition-colors active:text-[#141413]"
        >
          <Search className="h-[19px] w-[19px]" strokeWidth={1.75} />
          <span className="whitespace-nowrap">Axtarış</span>
        </button>

        <button
          type="button"
          onClick={onGoCart}
          className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            currentView === 'cart' ? 'text-[#141413]' : 'text-[#6D6D66]'
          }`}
        >
          <span className="relative inline-flex items-center">
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={currentView === 'cart' ? 2.2 : 1.75} />
            {cartCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#141413] px-1 text-[10px] font-semibold leading-none text-[#F9F9F7] tabular-nums">
                {cartCount}
              </span>
            )}
          </span>
          <span className="whitespace-nowrap">Səbət</span>
        </button>
      </div>
    </nav>
  );
}
