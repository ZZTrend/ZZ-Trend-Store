import {getMissingSupabaseConfigError, getSupabaseClient, SUPABASE_URL} from '../lib/supabaseClient';
import type {Category, Product, ProductImage, ProductVariant, StockStatus} from '../types/store';

interface RawProductRow {
  id: string | number;
  slug?: string | null;
  title?: string | null;
  category?: string | null;
  price?: number | string | null;
  description?: string | null;
  material?: string | null;
  images?: unknown;
  image_url?: string | null;
  image?: string | null;
  is_active?: boolean | null;
  active?: boolean | null;
  is_visible?: boolean | null;
  visible?: boolean | null;
  status?: string | null;
  deleted_at?: string | null;
  stock_status?: string | null;
  stock_qty?: number | null;
  stock?: number | null;
  sizes?: unknown;
  is_featured?: boolean | null;
  sort_order?: number | null;
  created_at?: string | null;
}

interface RawVariantRow {
  id: string;
  product_id: string | number;
  label: string;
  color_name: string | null;
  color_hex: string | null;
  size: string | null;
  stock_qty: number | null;
  sort_order: number | null;
}

export interface CatalogFetchResult {
  products: Product[];
  categories: Category[];
  error: string | null;
}

/**
 * Yalnız ictimai vitrin sütunları. "name" əvəzinə "title" istifadə olunur.
 * Təchizatçı linkləri və maya dəyəri/orijinal qiymət sütunları heç vaxt sorğulanmır.
 */
const CANDIDATE_COLUMNS: string[] = [
  'id',
  'title',
  'category',
  'price',
  'description',
  'material',
  'image_url',
  'images',
  'image',
  'slug',
  'is_active',
  'is_visible',
  'status',
  'deleted_at',
  'stock_status',
  'stock_qty',
  'sizes',
  'created_at',
];

const CORE_REQUIRED_COLUMNS = new Set(['id', 'title', 'price']);

const INACTIVE_STATUSES = new Set([
  'inactive',
  'passive',
  'pasif',
  'hidden',
  'gizli',
  'draft',
  'qaralama',
  'archived',
  'arxiv',
  'deleted',
  'silinmis',
  'silinmiş',
]);

function toSlug(value: string): string {
  const map: Record<string, string> = {
    ə: 'e',
    Ə: 'e',
    ş: 's',
    Ş: 's',
    ç: 'c',
    Ç: 'c',
    ğ: 'g',
    Ğ: 'g',
    ö: 'o',
    Ö: 'o',
    ü: 'u',
    Ü: 'u',
    ı: 'i',
    İ: 'i',
  };
  return value
    .trim()
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractMissingColumn(errorMessage: string): string | null {
  const postgrestMatch = errorMessage.match(/Could not find the '([a-zA-Z0-9_]+)' column/i);
  if (postgrestMatch?.[1]) return postgrestMatch[1];

  const pgMatch = errorMessage.match(/column\s+(?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)\s+does not exist/i);
  if (pgMatch?.[1]) return pgMatch[1];

  return null;
}

function isRowVisible(row: RawProductRow): boolean {
  if (row.deleted_at) return false;
  if (row.is_active === false) return false;
  if (row.active === false) return false;
  if (row.is_visible === false) return false;
  if (row.visible === false) return false;
  if (typeof row.status === 'string' && INACTIVE_STATUSES.has(row.status.trim().toLowerCase())) {
    return false;
  }
  return true;
}

function normalizeImages(row: RawProductRow, title: string): ProductImage[] {
  const collected: ProductImage[] = [];

  let rawImages: unknown = row.images;
  if (typeof rawImages === 'string' && rawImages.trim().length > 0) {
    const trimmed = rawImages.trim();
    if (trimmed.startsWith('[')) {
      try {
        rawImages = JSON.parse(trimmed);
      } catch {
        rawImages = [trimmed];
      }
    } else {
      rawImages = [trimmed];
    }
  }

  if (Array.isArray(rawImages)) {
    for (const entry of rawImages) {
      if (typeof entry === 'string' && entry.trim().length > 0) {
        collected.push({url: entry.trim(), alt: title});
      } else if (entry && typeof entry === 'object' && 'url' in entry && typeof entry.url === 'string') {
        const record = entry as Record<string, unknown>;
        if (String(record.url).trim().length > 0) {
          collected.push({
            url: String(record.url).trim(),
            alt: typeof record.alt === 'string' ? record.alt : title,
            label: typeof record.label === 'string' ? record.label : undefined,
            objectPosition: typeof record.objectPosition === 'string' ? record.objectPosition : undefined,
            scale: typeof record.scale === 'number' ? record.scale : undefined,
          });
        }
      }
    }
  }

  const singleUrl = (row.image_url ?? row.image ?? '').trim();
  if (singleUrl && !collected.some((img) => img.url === singleUrl)) {
    collected.unshift({url: singleUrl, alt: title});
  }

  return collected;
}

function normalizeStockStatus(row: RawProductRow, totalStock: number): StockStatus {
  if (row.stock_status === 'out_of_stock' || row.stock_status === 'low_stock' || row.stock_status === 'in_stock') {
    return row.stock_status;
  }
  if (totalStock <= 0) return 'out_of_stock';
  if (totalStock <= 3) return 'low_stock';
  return 'in_stock';
}

function buildDefaultVariants(row: RawProductRow): ProductVariant[] {
  const numericStock =
    typeof row.stock_qty === 'number'
      ? Math.max(0, row.stock_qty)
      : typeof row.stock === 'number'
        ? Math.max(0, row.stock)
        : row.stock_status === 'out_of_stock'
          ? 0
          : 10;

  let parsedSizes: string[] = [];
  if (Array.isArray(row.sizes)) {
    parsedSizes = row.sizes.map((s) => String(s).trim()).filter(Boolean);
  } else if (typeof row.sizes === 'string' && row.sizes.trim().length > 0) {
    parsedSizes = row.sizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (parsedSizes.length > 0) {
    return parsedSizes.map((size, idx) => ({
      id: `${String(row.id)}-sz-${idx}`,
      label: size,
      colorName: '',
      colorHex: '#141413',
      size,
      stockQty: numericStock,
    }));
  }

  return [
    {
      id: `${String(row.id)}-std`,
      label: 'Standart',
      colorName: '',
      colorHex: '#141413',
      size: 'Standart',
      stockQty: numericStock,
    },
  ];
}

function mapProductRow(row: RawProductRow, externalVariants: ProductVariant[], index: number): Product | null {
  const title = (row.title ?? '').trim();
  if (!title) return null;

  const priceNumber = Number(row.price ?? 0);
  const safePrice = Number.isFinite(priceNumber) ? Math.max(0, priceNumber) : 0;

  const categoryName = (row.category ?? 'Kolleksiya').trim() || 'Kolleksiya';
  const categorySlug = toSlug(categoryName) || 'kolleksiya';

  const idStr = String(row.id);
  const slug = (row.slug ?? '').trim() || `${toSlug(title) || 'mehsul'}-${idStr.slice(0, 6)}`;

  const variants = externalVariants.length > 0 ? externalVariants : buildDefaultVariants(row);
  const totalStock = variants.reduce((sum, v) => sum + v.stockQty, 0);

  return {
    id: idStr,
    slug,
    categorySlug,
    categoryName,
    titleAz: title,
    descriptionAz: (row.description ?? '').trim(),
    materialAz: (row.material ?? '').trim(),
    priceAzn: safePrice,
    images: normalizeImages(row, title),
    variants,
    isFeatured: Boolean(row.is_featured),
    stockStatus: normalizeStockStatus(row, totalStock),
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : index,
  };
}

export function deriveCategoriesFromProducts(products: Product[]): Category[] {
  const seen = new Map<string, Category>();
  let order = 1;
  for (const product of products) {
    if (!seen.has(product.categorySlug)) {
      seen.set(product.categorySlug, {
        id: `cat-${product.categorySlug}`,
        slug: product.categorySlug,
        nameAz: product.categoryName,
        sortOrder: order++,
      });
    }
  }
  return Array.from(seen.values());
}

/**
 * Məhsulları birbaşa Supabase "public.products" cədvəlindən ("title", "category", "price")
 * oxuyur. Əlavə status/aktiv filtri yalnız həmin sütunlar cədvəldə varsa və açıq şəkildə
 * deaktiv/silinmiş dəyər daşıyırsa tətbiq olunur. Xəta olarsa mesajı ekrana qaytarır.
 */
export async function fetchCatalogFromSupabase(): Promise<CatalogFetchResult> {
  const configError = getMissingSupabaseConfigError();
  const client = getSupabaseClient();
  if (configError || !client) {
    return {
      products: [],
      categories: [],
      error: configError ?? `Supabase bağlantısı qurulmayıb (${SUPABASE_URL}).`,
    };
  }

  let columns = [...CANDIDATE_COLUMNS];
  let productRows: RawProductRow[] | null = null;
  let lastErrorMessage: string | null = null;

  try {
    for (let attempt = 0; attempt < CANDIDATE_COLUMNS.length + 2; attempt++) {
      const selectList = columns.join(', ');
      let query = client.from('products').select(selectList);

      if (columns.includes('created_at')) {
        query = query.order('created_at', {ascending: false});
      } else if (columns.includes('id')) {
        query = query.order('id', {ascending: false});
      }

      const {data, error} = await query;

      if (!error) {
        productRows = Array.isArray(data) ? (data as unknown as RawProductRow[]) : [];
        lastErrorMessage = null;
        break;
      }

      const rawMessage = error.message ?? 'Naməlum Supabase xətası';
      const missingCol = extractMissingColumn(rawMessage);

      if (missingCol && columns.includes(missingCol) && !CORE_REQUIRED_COLUMNS.has(missingCol)) {
        columns = columns.filter((col) => col !== missingCol);
        continue;
      }

      const codeSuffix = error.code ? ` (kod: ${error.code})` : '';
      lastErrorMessage = `Supabase sorğu xətası: ${rawMessage}${codeSuffix}`;
      break;
    }

    if (lastErrorMessage) {
      return {
        products: [],
        categories: [],
        error: lastErrorMessage,
      };
    }

    if (!productRows || productRows.length === 0) {
      return {
        products: [],
        categories: [],
        error: null,
      };
    }

    const visibleRows = productRows.filter(isRowVisible);
    if (visibleRows.length === 0) {
      return {
        products: [],
        categories: [],
        error: null,
      };
    }

    const productIds = visibleRows.map((p) => String(p.id));
    const variantsByProduct = new Map<string, ProductVariant[]>();

    try {
      const {data: variantRows, error: variantError} = await client
        .from('product_variants')
        .select('id, product_id, label, color_name, color_hex, size, stock_qty, sort_order')
        .in('product_id', productIds)
        .order('sort_order', {ascending: true});

      if (!variantError && Array.isArray(variantRows)) {
        for (const row of variantRows as RawVariantRow[]) {
          const key = String(row.product_id);
          const list = variantsByProduct.get(key) ?? [];
          list.push({
            id: String(row.id),
            label: row.label,
            colorName: row.color_name ?? '',
            colorHex: row.color_hex ?? '#141413',
            size: row.size ?? 'Standart',
            stockQty: row.stock_qty ?? 0,
          });
          variantsByProduct.set(key, list);
        }
      }
    } catch {
      // product_variants cədvəli mövcud deyilsə Standart variant istifadə olunur
    }

    const products: Product[] = [];
    visibleRows.forEach((row, index) => {
      const mapped = mapProductRow(row, variantsByProduct.get(String(row.id)) ?? [], index);
      if (mapped) {
        products.push(mapped);
      }
    });

    return {
      products,
      categories: deriveCategoriesFromProducts(products),
      error: null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Şəbəkə xətası baş verdi.';
    return {
      products: [],
      categories: [],
      error: `Supabase bağlantı xətası: ${message}`,
    };
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const result = await fetchCatalogFromSupabase();
  return result.products;
}

export async function fetchCategories(products?: Product[]): Promise<Category[]> {
  if (products) {
    return deriveCategoriesFromProducts(products);
  }
  const result = await fetchCatalogFromSupabase();
  return result.categories;
}
