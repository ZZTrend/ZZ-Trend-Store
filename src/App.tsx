import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {CartCheckoutView} from './components/CartCheckoutView';
import {Footer} from './components/Footer';
import {Header} from './components/Header';
import {HomeView} from './components/HomeView';
import {MobileBottomNav} from './components/MobileBottomNav';
import {ProductDetailView} from './components/ProductDetailView';
import {fetchCatalogFromSupabase} from './services/catalogService';
import type {CartItem, Category, OrderConfirmation, Product, ProductVariant} from './types/store';

type RouteState =
  | {view: 'home'}
  | {view: 'product'; slug: string}
  | {view: 'cart'};

function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return {view: 'home'};
  if (cleaned === 'cart') return {view: 'cart'};
  if (cleaned.startsWith('product/')) {
    const slug = decodeURIComponent(cleaned.slice('product/'.length));
    if (slug) return {view: 'product', slug};
  }
  return {view: 'home'};
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute(window.location.hash));
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Səbət yalnız canlı sessiya yaddaşında saxlanılır (localStorage fallback yoxdur)
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [lastConfirmation, setLastConfirmation] = useState<OrderConfirmation | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);

  const loadCatalog = useCallback(async (showLoader = true) => {
    const currentRequestId = ++requestIdRef.current;
    if (showLoader) {
      setIsLoading(true);
    }
    try {
      const {products: prods, categories: cats, error} = await fetchCatalogFromSupabase();
      if (currentRequestId !== requestIdRef.current) return;

      setCategories(cats);
      setProducts(prods);
      setLoadError(error);

      // Silinmiş məhsullar səbətdə qalmasın
      const liveIds = new Set(prods.map((p) => p.id));
      setCartItems((prev) => prev.filter((item) => liveIds.has(item.productId)));

      // Silinmiş kateqoriya aktivdirsə "Hamısı"-na qaytar
      setActiveCategory((prev) =>
        prev === 'all' || cats.some((c) => c.slug === prev) ? prev : 'all'
      );
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadCatalog(true);
  }, [loadCatalog]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        loadCatalog(false);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [loadCatalog]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({top: 0, behavior: 'auto'});
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigate = useCallback((nextRoute: RouteState) => {
    const nextHash =
      nextRoute.view === 'home'
        ? '#/'
        : nextRoute.view === 'cart'
          ? '#/cart'
          : `#/product/${encodeURIComponent(nextRoute.slug)}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
    setRoute(nextRoute);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const handleGoHome = useCallback(
    (categorySlug?: string) => {
      if (categorySlug) {
        setActiveCategory(categorySlug);
      }
      navigate({view: 'home'});
      if (categorySlug && categorySlug !== 'all') {
        window.setTimeout(() => {
          const el = document.getElementById('kataloq');
          if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
        }, 60);
      }
    },
    [navigate]
  );

  const handleFocusSearch = useCallback(() => {
    if (route.view !== 'home') {
      navigate({view: 'home'});
      window.setTimeout(() => {
        searchInputRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
        searchInputRef.current?.focus();
      }, 120);
      return;
    }
    searchInputRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    searchInputRef.current?.focus();
  }, [navigate, route.view]);

  const handleAddToCart = useCallback(
    (product: Product, variant: ProductVariant, quantity: number) => {
      const key = `${product.id}__${variant.id}`;
      setLastConfirmation(null);
      setCartItems((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = Math.min(variant.stockQty || 10, existing.quantity + quantity);
          return prev.map((item) => (item.key === key ? {...item, quantity: nextQty} : item));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            titleAz: product.titleAz,
            categoryName: product.categoryName,
            priceAzn: product.priceAzn,
            imageUrl: product.images[0]?.url ?? '',
            variantId: variant.id,
            variantLabel: variant.label,
            size: variant.size,
            colorName: variant.colorName,
            quantity,
            maxStock: Math.max(1, variant.stockQty),
          },
        ];
      });
      showToast(`${product.titleAz} (${variant.size}) səbətə əlavə olundu`);
    },
    [showToast]
  );

  const handleUpdateQty = useCallback((key: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.key === key ? {...item, quantity: Math.min(item.maxStock, nextQty)} : item
      )
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const activeProduct = useMemo(() => {
    if (route.view !== 'product') return null;
    return products.find((item) => item.slug === route.slug) ?? null;
  }, [products, route]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    const sameCategory = products.filter(
      (item) => item.id !== activeProduct.id && item.categorySlug === activeProduct.categorySlug
    );
    const others = products.filter(
      (item) => item.id !== activeProduct.id && item.categorySlug !== activeProduct.categorySlug
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [products, activeProduct]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F9F9F7] text-[#141413]">
      <Header
        categories={categories}
        activeCategory={activeCategory}
        cartCount={cartCount}
        currentView={route.view}
        onGoHome={handleGoHome}
        onGoCart={() => navigate({view: 'cart'})}
      />

      <div className="flex-1">
        {route.view === 'home' && (
          <HomeView
            categories={categories}
            products={products}
            isLoading={isLoading}
            loadError={loadError}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            searchInputRef={searchInputRef}
            onCategoryChange={setActiveCategory}
            onSearchChange={setSearchQuery}
            onSelectProduct={(slug) => navigate({view: 'product', slug})}
            onRefresh={() => loadCatalog(true)}
          />
        )}

        {route.view === 'product' && activeProduct && (
          <ProductDetailView
            product={activeProduct}
            relatedProducts={relatedProducts}
            onBack={() => navigate({view: 'home'})}
            onSelectProduct={(slug) => navigate({view: 'product', slug})}
            onAddToCart={handleAddToCart}
          />
        )}

        {route.view === 'product' && !activeProduct && !isLoading && (
          <main className="mx-auto max-w-2xl px-4 py-16 text-center">
            <h1 className="text-xl font-bold text-[#141413]">Məhsul tapılmadı</h1>
            <p className="mt-2 text-sm text-[#5C5C56]">
              Bu məhsul artıq vitrindən çıxarılıb və ya mövcud deyil.
            </p>
            <button
              type="button"
              onClick={() => navigate({view: 'home'})}
              className="mt-5 min-h-[44px] rounded-lg bg-[#141413] px-5 text-sm font-semibold text-[#F9F9F7]"
            >
              Vitrinə qayıt
            </button>
          </main>
        )}

        {route.view === 'cart' && (
          <CartCheckoutView
            items={cartItems}
            lastConfirmation={lastConfirmation}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onOrderConfirmed={setLastConfirmation}
            onBackToCatalog={() => navigate({view: 'home'})}
          />
        )}
      </div>

      <Footer />

      {route.view !== 'product' && (
        <MobileBottomNav
          currentView={route.view}
          cartCount={cartCount}
          onGoHome={() => handleGoHome()}
          onFocusSearch={handleFocusSearch}
          onGoCart={() => navigate({view: 'cart'})}
        />
      )}

      {/* Subtle transient cart confirmation toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-xl bg-[#141413] px-4 py-3 text-sm text-[#F9F9F7] shadow-lg"
        >
          <span className="truncate font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              navigate({view: 'cart'});
            }}
            className="whitespace-nowrap shrink-0 border-b border-[#F9F9F7]/70 text-xs font-semibold text-[#F9F9F7]"
          >
            Səbətə bax
          </button>
        </div>
      )}
    </div>
  );
}
