import {type RefObject, useMemo} from 'react';
import {AlertCircle, ArrowDown, RefreshCw, Search, X} from 'lucide-react';
import {SUPABASE_URL} from '../lib/supabaseClient';
import type {Category, Product} from '../types/store';
import {ProductCard} from './ProductCard';
import {SafeImage} from './SafeImage';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  isLoading: boolean;
  loadError: string | null;
  activeCategory: string;
  searchQuery: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onCategoryChange: (slug: string) => void;
  onSearchChange: (query: string) => void;
  onSelectProduct: (slug: string) => void;
  onRefresh: () => void;
}

export function HomeView({
  categories,
  products,
  isLoading,
  loadError,
  activeCategory,
  searchQuery,
  searchInputRef,
  onCategoryChange,
  onSearchChange,
  onSelectProduct,
  onRefresh,
}: HomeViewProps) {
  const heroPrimary = products[0];
  const heroSecondary = products.length > 1 ? products[1] : undefined;
  const hasProducts = products.length > 0;

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.categorySlug === activeCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        product.titleAz.toLowerCase().includes(normalizedQuery) ||
        product.categoryName.toLowerCase().includes(normalizedQuery) ||
        product.descriptionAz.toLowerCase().includes(normalizedQuery) ||
        product.materialAz.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const scrollToCatalog = () => {
    const el = document.getElementById('kataloq');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Split Editorial Hero */}
      <section
        className={`grid grid-cols-1 gap-8 pb-10 pt-6 md:items-stretch md:gap-10 md:pb-14 md:pt-10 ${
          hasProducts ? 'md:grid-cols-12' : 'md:grid-cols-1'
        }`}
      >
        <div
          className={`flex flex-col justify-center ${
            hasProducts ? 'md:col-span-5 lg:col-span-5' : 'max-w-2xl'
          }`}
        >
          <p className="text-[13px] font-medium text-[#5C5C56]">
            Yeni mövsüm kolleksiyası · Bakı və regionlara çatdırılma
          </p>
          <h1 className="text-balance mt-3 text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#141413]">
            Sakit zəriflik, gündəlik seçim.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#5C5C56]">
            Hər detalı diqqətlə seçilmiş geyim, çanta, ayaqqabı və aksesuarlar. Aydın AZN qiymətlər və birbaşa sifariş.
          </p>
          {hasProducts && (
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#141413] px-6 py-3 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2B2B28]"
              >
                <span>Kolleksiyaya bax</span>
                <ArrowDown className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('all');
                  if (heroPrimary) onSelectProduct(heroPrimary.slug);
                }}
                className="min-h-[44px] border-b border-[#141413]/40 pb-0.5 text-sm font-medium text-[#141413] transition-colors hover:border-[#141413]"
              >
                Seçilən model
              </button>
            </div>
          )}
        </div>

        {/* Visual Editorial Pair — yalnız bazada real məhsul olduqda göstərilir */}
        {hasProducts && (
          <div
            className={`grid gap-3 sm:gap-4 md:col-span-7 lg:col-span-7 ${
              heroSecondary ? 'grid-cols-12' : 'grid-cols-1'
            }`}
          >
            <button
              type="button"
              onClick={() => heroPrimary && onSelectProduct(heroPrimary.slug)}
              className={`group relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#ECECE7] text-left md:h-full md:min-h-[380px] md:aspect-auto lg:min-h-[440px] ${
                heroSecondary ? 'col-span-7' : 'col-span-1'
              }`}
              aria-label={heroPrimary?.titleAz ?? 'Əsas model'}
            >
              <SafeImage
                src={heroPrimary?.images[0]?.url ?? ''}
                alt={heroPrimary?.titleAz ?? 'ZZ Trend əsas model'}
                loading="eager"
                className="group-hover:scale-[1.03]"
              />
            </button>
            {heroSecondary && (
              <button
                type="button"
                onClick={() => onSelectProduct(heroSecondary.slug)}
                className="group relative col-span-5 aspect-[3/4] overflow-hidden rounded-2xl bg-[#ECECE7] text-left md:h-full md:min-h-[380px] md:aspect-auto lg:min-h-[440px]"
                aria-label={heroSecondary.titleAz}
              >
                <SafeImage
                  src={heroSecondary.images[0]?.url ?? ''}
                  alt={heroSecondary.titleAz}
                  loading="eager"
                  className="group-hover:scale-[1.03]"
                />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Catalog Section: Search + Interactive Category Filters + Grid */}
      <section id="kataloq" className="scroll-mt-20 border-t border-[#E6E6E1] py-8 md:py-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141413] sm:text-[26px]">
              Vitrin
            </h2>
            <p className="mt-1 text-sm text-[#5C5C56] tabular-nums">
              {isLoading
                ? 'Məhsullar yüklənir...'
                : loadError
                  ? 'Məhsullar oxuna bilmədi'
                  : `${filteredProducts.length} məhsul göstərilir`}
            </p>
          </div>

          {/* Search input */}
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7A73]"
              strokeWidth={1.75}
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Məhsul axtar..."
              aria-label="Məhsul axtarışı"
              disabled={!hasProducts && !isLoading}
              className="min-h-[44px] w-full rounded-lg border border-[#E2E2DC] bg-white pl-10 pr-10 text-sm text-[#141413] placeholder:text-[#8A8A82] transition-colors focus:border-[#141413] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#5C5C56] hover:bg-[#F1F1EE] hover:text-[#141413]"
                aria-label="Axtarışı təmizlə"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Bar */}
        {hasProducts && (
          <div
            role="tablist"
            aria-label="Kateqoriya filtrləri"
            className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => onCategoryChange('all')}
              className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[#141413] text-[#F9F9F7]'
                  : 'bg-[#ECECE7] text-[#3F3F3A] hover:bg-[#E2E2DC]'
              }`}
            >
              Hamısı
            </button>
            {categories.map((category) => {
              const isActive = activeCategory === category.slug;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(category.slug)}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#141413] text-[#F9F9F7]'
                      : 'bg-[#ECECE7] text-[#3F3F3A] hover:bg-[#E2E2DC]'
                  }`}
                >
                  {category.nameAz}
                </button>
              );
            })}
          </div>
        )}

        {/* Product Grid */}
        {isLoading ? (
          <div className="mt-7 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
            {Array.from({length: 6}).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[3/4] w-full rounded-xl bg-[#ECECE7]" />
                <div className="mt-3 h-3 w-16 rounded bg-[#ECECE7]" />
                <div className="mt-2 h-4 w-3/4 rounded bg-[#ECECE7]" />
                <div className="mt-2 h-4 w-1/3 rounded bg-[#ECECE7]" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-10 rounded-xl border border-[#E5C6C6] bg-[#FDF6F6] px-6 py-10 text-center"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F6E0E0] text-[#8F2424]">
              <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-base font-semibold text-[#5C1A1A]">
              Məhsulları yükləyərkən xəta baş verdi
            </p>
            <p className="mx-auto mt-2 max-w-lg break-words text-sm text-[#7A2727]">{loadError}</p>
            <p className="mt-2 break-all text-xs text-[#8E4B4B]">Ünvan: {SUPABASE_URL}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2B2B28]"
            >
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Yenidən cəhd et</span>
            </button>
          </div>
        ) : !hasProducts ? (
          <div className="mt-10 rounded-xl border border-[#E6E6E1] bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#141413]">Hazırda vitrində məhsul yoxdur</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#5C5C56]">
              Yeni məhsullar əlavə olunduqda burada avtomatik görünəcək.
            </p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2B2B28]"
            >
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Yenilə</span>
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[#E6E6E1] bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold text-[#141413]">Axtarışa uyğun məhsul tapılmadı</p>
            <p className="mt-1.5 text-sm text-[#5C5C56]">
              Fərqli açar söz yoxlayın və ya bütün kateqoriyalara qayıdın.
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('all');
                onSearchChange('');
              }}
              className="mt-5 min-h-[44px] rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-semibold text-[#F9F9F7] transition-colors hover:bg-[#2B2B28]"
            >
              Filtrləri sıfırla
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
