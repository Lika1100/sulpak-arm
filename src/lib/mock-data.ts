import type {
  AppNotification,
  CategoryNode,
  City,
  Competitor,
  CompetitorEvent,
  CompetitorHistoryPoint,
  Marketplace,
  PricePoint,
  Product,
} from "./types";

const TODAY = new Date("2026-07-03T00:00:00+05:00");

function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDaysAgo(days: number): string {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

// Kaspi-style retail endings: sellers price at 184 990 / 249 490, not 185 000.
export function toRetail(value: number, step: number): number {
  return roundToStep(value, step) - 10;
}

export const CITIES: City[] = [
  { id: "almaty", name: "Алматы" },
  { id: "astana", name: "Астана" },
  { id: "shymkent", name: "Шымкент" },
  { id: "karaganda", name: "Караганда" },
];

export const MARKETPLACES: Marketplace[] = [
  { id: "kaspi", name: "Kaspi.kz", enabled: true },
  { id: "halyk", name: "halykmarket", enabled: false },
  { id: "ozon", name: "Ozon", enabled: false },
  { id: "wb", name: "Wildberries", enabled: false },
];

export const COMPETITORS: Competitor[] = [
  {
    id: "technodom",
    name: "Technodom",
    cabinetName: "TechnoDom KZ",
    initials: "TD",
    seriesColor: "series-1",
    rating: 4.7,
    ratingDelta30d: 0.1,
    reviewCount: 128_430,
    reviewDelta30d: 2140,
    citiesCovered: 10,
    categoriesCovered: ["Холодильники", "Стиральные машины", "Телевизоры", "Смартфоны", "Кондиционеры"],
    skuOverlap: 94,
    onKaspiSince: "2015",
  },
  {
    id: "mechta",
    name: "Мечта",
    cabinetName: "Mechta.kz",
    initials: "МЧ",
    seriesColor: "series-2",
    rating: 4.6,
    ratingDelta30d: 0,
    reviewCount: 96_210,
    reviewDelta30d: 1310,
    citiesCovered: 9,
    categoriesCovered: ["Холодильники", "Стиральные машины", "Телевизоры", "Кондиционеры"],
    skuOverlap: 88,
    onKaspiSince: "2016",
  },
  {
    id: "alser",
    name: "Alser",
    cabinetName: "Alser Group",
    initials: "AL",
    seriesColor: "series-3",
    rating: 4.5,
    ratingDelta30d: -0.1,
    reviewCount: 54_870,
    reviewDelta30d: 640,
    citiesCovered: 6,
    categoriesCovered: ["Холодильники", "Смартфоны", "Телевизоры"],
    skuOverlap: 71,
    onKaspiSince: "2018",
  },
  {
    id: "evrika",
    name: "Эврика",
    cabinetName: "Evrika Shop",
    initials: "ЭВ",
    seriesColor: "series-4",
    rating: 4.4,
    ratingDelta30d: 0.2,
    reviewCount: 31_920,
    reviewDelta30d: 890,
    citiesCovered: 5,
    categoriesCovered: ["Смартфоны", "Телевизоры", "Кондиционеры"],
    skuOverlap: 63,
    onKaspiSince: "2019",
  },
  {
    id: "dns",
    name: "DNS",
    cabinetName: "DNS Kazakhstan",
    initials: "DNS",
    seriesColor: "series-5",
    rating: 4.6,
    ratingDelta30d: 0.1,
    reviewCount: 74_050,
    reviewDelta30d: 1520,
    citiesCovered: 7,
    categoriesCovered: ["Холодильники", "Стиральные машины", "Смартфоны", "Телевизоры"],
    skuOverlap: 82,
    onKaspiSince: "2017",
  },
  {
    id: "halykmarket",
    name: "halykmarket",
    cabinetName: "halykmarket",
    initials: "HM",
    seriesColor: "series-6",
    rating: 4.3,
    ratingDelta30d: -0.1,
    reviewCount: 18_640,
    reviewDelta30d: 410,
    citiesCovered: 4,
    categoriesCovered: ["Смартфоны", "Кондиционеры"],
    skuOverlap: 47,
    onKaspiSince: "2021",
  },
];

const ALL_COMPETITOR_IDS = COMPETITORS.map((c) => c.id);

const FALLBACK_SERIES_HUE_STEP = 47; // coprime-ish with 360, keeps generated hues spread out

// Single source of truth for "which color does this competitor's line get" — used by
// both the chart and its legend so they can never drift out of sync. Known competitors
// keep their curated CSS var; anything outside COMPETITORS (the roster growing past what's
// been manually assigned a series-N) still gets a stable, distinct color instead of
// falling back to a shared gray.
export function getCompetitorColor(competitorId: string): string {
  const competitor = COMPETITORS.find((c) => c.id === competitorId);
  if (competitor) return `var(--${competitor.seriesColor})`;
  let hash = 0;
  for (let i = 0; i < competitorId.length; i++) hash = (hash * 31 + competitorId.charCodeAt(i)) | 0;
  const hue = Math.abs(hash * FALLBACK_SERIES_HUE_STEP) % 360;
  return `hsl(${hue}, 62%, 52%)`;
}

export const CATEGORY_TREE: CategoryNode[] = [
  {
    id: "climate",
    name: "Кондиционеры",
    productIds: ["ac-lg-p09sp2", "ac-haier-hsu12"],
  },
  {
    id: "fridges",
    name: "Холодильники",
    productIds: ["fridge-samsung-rb33", "fridge-lg-ga-b509"],
  },
  {
    id: "washers",
    name: "Стиральные машины",
    productIds: ["washer-samsung-ww70", "washer-lg-f2j3"],
  },
  {
    id: "tv",
    name: "Телевизоры",
    productIds: ["tv-samsung-au7200", "tv-lg-ur78006"],
  },
  {
    id: "smartphones",
    name: "Смартфоны",
    productIds: ["phone-iphone-15", "phone-galaxy-s24"],
  },
];

type ProductSeed = {
  id: string;
  sku: string;
  article1c: string;
  name: string;
  brand: string;
  categoryPath: string[];
  basePrice: number;
  seed: number;
  trackedCompetitorIds: string[];
  promoWindow?: [number, number];
  promoLabel?: string;
  stockStatus?: Product["stockStatus"];
};

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: "ac-lg-p09sp2",
    sku: "103481922",
    article1c: "SP-118820",
    name: 'Кондиционер LG P09SP2 9000 BTU Dual Inverter',
    brand: "LG",
    categoryPath: ["Кондиционеры"],
    basePrice: 189_900,
    seed: 1001,
    trackedCompetitorIds: ["technodom", "mechta", "evrika", "halykmarket"],
    promoWindow: [12, 2],
    promoLabel: "Летняя распродажа",
  },
  {
    id: "ac-haier-hsu12",
    sku: "103552011",
    article1c: "SP-118955",
    name: "Кондиционер Haier HSU-12HNM03/R2 12000 BTU",
    brand: "Haier",
    categoryPath: ["Кондиционеры"],
    basePrice: 249_900,
    seed: 1002,
    trackedCompetitorIds: ["technodom", "mechta", "evrika"],
  },
  {
    id: "fridge-samsung-rb33",
    sku: "101229087",
    article1c: "SP-104412",
    name: "Холодильник Samsung RB33A32N0SA/WT",
    brand: "Samsung",
    categoryPath: ["Холодильники"],
    basePrice: 349_900,
    seed: 1003,
    trackedCompetitorIds: ["technodom", "mechta", "alser", "dns"],
    stockStatus: "low_stock",
  },
  {
    id: "fridge-lg-ga-b509",
    sku: "101330456",
    article1c: "SP-104588",
    name: "Холодильник LG GA-B509CQZM",
    brand: "LG",
    categoryPath: ["Холодильники"],
    basePrice: 459_900,
    seed: 1004,
    trackedCompetitorIds: ["technodom", "mechta", "alser", "dns"],
    promoWindow: [25, 18],
    promoLabel: "Скидка недели",
  },
  {
    id: "washer-samsung-ww70",
    sku: "100987214",
    article1c: "SP-098213",
    name: "Стиральная машина Samsung WW70T4020CE",
    brand: "Samsung",
    categoryPath: ["Стиральные машины"],
    basePrice: 189_900,
    seed: 1005,
    trackedCompetitorIds: ["technodom", "mechta", "dns"],
  },
  {
    id: "washer-lg-f2j3",
    sku: "100876543",
    article1c: "SP-098340",
    name: "Стиральная машина LG F2J3NS0W",
    brand: "LG",
    categoryPath: ["Стиральные машины"],
    basePrice: 159_900,
    seed: 1006,
    trackedCompetitorIds: ["technodom", "mechta", "dns"],
  },
  {
    id: "tv-samsung-au7200",
    sku: "102456781",
    article1c: "SP-111287",
    name: 'Телевизор Samsung UE55AU7200UXCE 55" 4K',
    brand: "Samsung",
    categoryPath: ["Телевизоры"],
    basePrice: 229_900,
    seed: 1007,
    trackedCompetitorIds: ["technodom", "alser", "evrika", "dns"],
  },
  {
    id: "tv-lg-ur78006",
    sku: "102567890",
    article1c: "SP-111390",
    name: 'Телевизор LG 55UR78006LB 55" 4K',
    brand: "LG",
    categoryPath: ["Телевизоры"],
    basePrice: 259_900,
    seed: 1008,
    trackedCompetitorIds: ["technodom", "mechta", "alser", "dns"],
  },
  {
    id: "phone-iphone-15",
    sku: "104112233",
    article1c: "SP-125501",
    name: "Смартфон Apple iPhone 15 128GB",
    brand: "Apple",
    categoryPath: ["Смартфоны"],
    basePrice: 389_900,
    seed: 1009,
    trackedCompetitorIds: ["technodom", "alser", "evrika", "dns", "halykmarket"],
    promoWindow: [6, 0],
    promoLabel: "Trade-in бонус",
  },
  {
    id: "phone-galaxy-s24",
    sku: "104223344",
    article1c: "SP-125688",
    name: "Смартфон Samsung Galaxy S24 256GB",
    brand: "Samsung",
    categoryPath: ["Смартфоны"],
    basePrice: 344_900,
    seed: 1010,
    trackedCompetitorIds: ["technodom", "alser", "dns", "halykmarket"],
  },
];

const HISTORY_DAYS = 395;

// Каждый кабинет ведёт себя по-своему: Technodom репрайсит почти ежедневно и держится
// у минимума, Alser пересматривает цены раз в неделю и стоит дороже, halykmarket
// дёргается и чаще выпадает из наличия. Это то, что видно на реальных карточках Kaspi.
type CompetitorPersonality = {
  /** вероятность пересмотра цены в конкретный день */
  cadence: number;
  /** множитель дневного шума */
  noise: number;
  /** систематическое смещение целевой цены от рыночной базы */
  offsetBias: number;
  /** вероятность окна «нет в наличии» на данном товаре за год */
  oosChance: number;
};

const PERSONALITIES: Record<string, CompetitorPersonality> = {
  technodom: { cadence: 0.85, noise: 1.0, offsetBias: -0.002, oosChance: 0.15 },
  mechta: { cadence: 0.5, noise: 1.2, offsetBias: -0.004, oosChance: 0.2 },
  alser: { cadence: 0.2, noise: 0.8, offsetBias: 0.022, oosChance: 0.3 },
  evrika: { cadence: 0.45, noise: 1.9, offsetBias: 0.008, oosChance: 0.3 },
  dns: { cadence: 0.3, noise: 0.7, offsetBias: 0.026, oosChance: 0.2 },
  halykmarket: { cadence: 0.35, noise: 1.6, offsetBias: 0.014, oosChance: 0.45 },
};

// Сезонность категории: кондиционеры дорожают к лету, телевизоры проседают на
// ноябрьских распродажах, смартфоны плавно дешевеют по мере старения модели.
function seasonalFactor(productId: string, month: number, progress01: number): number {
  if (productId.startsWith("ac-")) {
    if (month >= 6 && month <= 8) return 1.045;
    if (month === 5) return 1.02;
    if (month === 9) return 1.01;
    if (month >= 11 || month <= 2) return 0.965;
    return 1;
  }
  if (productId.startsWith("tv-")) {
    if (month === 11) return 0.94;
    if (month === 12) return 0.975;
    return 1;
  }
  if (productId.startsWith("phone-")) {
    return 1.05 - 0.09 * progress01;
  }
  return 1;
}

function generateHistory(seedInput: ProductSeed): PricePoint[] {
  const rng = mulberry32(seedInput.seed);
  const step = seedInput.basePrice >= 300_000 ? 1000 : seedInput.basePrice >= 150_000 ? 500 : 100;

  // Our price: an active repricer chasing the market minimum, not a static list price.
  // It undercuts the cheapest competitor by a step (within a margin floor/ceiling) whenever
  // it reprices — Sulpak competes and moves, it doesn't sit still while others walk around it.
  const undercutSteps = 1 + Math.floor(rng() * 2);
  const repriceChance = 0.35 + rng() * 0.3;
  let ourCurrentPrice = toRetail(seedInput.basePrice, step);

  // Competitor random walks with mean reversion around an offset from the list price.
  // Walked for ALL market sellers, not just the ones this product's UI displays as
  // named lines/rows — so "минимальная цена рынка" and "позиция" reflect the whole card,
  // including a seller we don't surface individually.
  const competitorState: Record<string, { price: number; targetOffset: number }> = {};
  for (const cid of ALL_COMPETITOR_IDS) {
    const p = PERSONALITIES[cid];
    const offset = 1 + p.offsetBias + (rng() - 0.5) * 0.04;
    competitorState[cid] = { price: roundToStep(seedInput.basePrice * offset, step), targetOffset: offset };
  }

  // Окна «нет в наличии» — реальные карточки регулярно пустеют на несколько дней;
  // на графике это даёт честный разрыв линии, а не выдуманную цену.
  const oosWindows: Record<string, Array<[number, number]>> = {};
  for (const cid of ALL_COMPETITOR_IDS) {
    const windows: Array<[number, number]> = [];
    if (rng() < PERSONALITIES[cid].oosChance) {
      const start = 15 + Math.floor(rng() * (HISTORY_DAYS - 60));
      const len = 4 + Math.floor(rng() * 9);
      windows.push([start + len, start]); // [от, до] в днях назад
    }
    oosWindows[cid] = windows;
  }

  const points: PricePoint[] = [];
  for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
    const iso = isoDaysAgo(i);
    const month = Number(iso.slice(5, 7));
    const progress01 = (HISTORY_DAYS - 1 - i) / (HISTORY_DAYS - 1);
    const seasonal = seasonalFactor(seedInput.id, month, progress01);

    const competitors: Record<string, number | null> = {};
    for (const cid of ALL_COMPETITOR_IDS) {
      const st = competitorState[cid];
      const p = PERSONALITIES[cid];
      if (rng() < 0.03) {
        st.targetOffset = 1 + p.offsetBias + (rng() - 0.5) * 0.06;
      }
      if (rng() < p.cadence) {
        const target = seedInput.basePrice * st.targetOffset * seasonal;
        const drift = (target - st.price) * 0.2;
        const noise = (rng() - 0.5) * step * 3 * p.noise;
        st.price = roundToStep(st.price + drift + noise, step);
        if (st.price < step * 10) st.price = step * 10;
      }
      const inOos = oosWindows[cid].some(([from, to]) => i <= from && i >= to);
      competitors[cid] = inOos ? null : toRetail(st.price, step);
    }

    const inStock = Object.values(competitors).filter((v): v is number => v != null);
    const minPrice = inStock.length > 0 ? Math.min(...inStock) : toRetail(seedInput.basePrice * seasonal, step);

    // Маржинальные отсечки следуют за сезонной себестоимостью, а не заморожены на год.
    const floor = toRetail(seedInput.basePrice * 0.86 * seasonal, step);
    const ceiling = toRetail(seedInput.basePrice * 1.06 * seasonal, step);
    if (rng() < repriceChance) {
      const desired = minPrice - undercutSteps * step;
      ourCurrentPrice = Math.min(ceiling, Math.max(floor, desired));
    }
    const ourPrice = ourCurrentPrice;

    let promoPrice: number | undefined;
    if (seedInput.promoWindow) {
      const [from, to] = seedInput.promoWindow;
      if (i <= from && i >= to) {
        promoPrice = toRetail(ourPrice * 0.91, step);
      }
    }

    points.push({
      date: iso,
      ourPrice,
      minPrice,
      promoPrice,
      competitors,
    });
  }

  return points;
}

export function rankOnDay(point: PricePoint): number {
  const effectiveOurPrice = point.promoPrice ?? point.ourPrice;
  const prices = [effectiveOurPrice, ...(Object.values(point.competitors).filter((v): v is number => v != null))];
  prices.sort((a, b) => a - b);
  return prices.indexOf(effectiveOurPrice) + 1;
}

function buildProduct(seedInput: ProductSeed): Product {
  const history = generateHistory(seedInput);
  const step = seedInput.basePrice >= 300_000 ? 1000 : seedInput.basePrice >= 150_000 ? 500 : 100;
  const last = history[history.length - 1];
  const weekAgo = history[history.length - 8];

  const minEntry = Object.entries(last.competitors).reduce<{ id: string; price: number } | null>((best, [id, price]) => {
    if (price == null) return best;
    if (!best || price < best.price) return { id, price };
    return best;
  }, null);

  const rankToday = rankOnDay(last);
  const rankWeekAgo = rankOnDay(weekAgo);

  return {
    id: seedInput.id,
    sku: seedInput.sku,
    article1c: seedInput.article1c,
    name: seedInput.name,
    brand: seedInput.brand,
    categoryPath: seedInput.categoryPath,
    ourPrice: last.ourPrice,
    rrp: toRetail(seedInput.basePrice * 1.05, step),
    rank: rankToday,
    rankDelta7d: rankWeekAgo - rankToday,
    minCompetitorPrice: minEntry?.price ?? last.minPrice,
    minCompetitorName: COMPETITORS.find((c) => c.id === minEntry?.id)?.name ?? "—",
    trackedCompetitorIds: seedInput.trackedCompetitorIds,
    hasPromo: Boolean(last.promoPrice),
    promoLabel: seedInput.promoLabel,
    stockStatus: seedInput.stockStatus ?? "in_stock",
    history,
  };
}

export const PRODUCTS: Product[] = PRODUCT_SEEDS.map(buildProduct);

export const PRODUCTS_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export function getProduct(id: string): Product | undefined {
  return PRODUCTS_BY_ID[id];
}

export const DEFAULT_PRODUCT_ID = "ac-lg-p09sp2";

// ---------- Competitor rating / review history ----------

const COMPETITOR_HISTORY_DAYS = 180;

function generateCompetitorHistory(seed: number, ratingNow: number, reviewsNow: number): CompetitorHistoryPoint[] {
  const rng = mulberry32(seed);
  const points: CompetitorHistoryPoint[] = [];
  let rating = ratingNow - 0.15 + rng() * 0.1;
  let reviews = Math.round(reviewsNow * 0.82);
  const reviewGrowthPerDay = (reviewsNow - reviews) / COMPETITOR_HISTORY_DAYS;

  for (let i = COMPETITOR_HISTORY_DAYS - 1; i >= 0; i--) {
    rating += (rng() - 0.47) * 0.01;
    rating = Math.max(3.9, Math.min(4.95, rating));
    reviews += Math.round(reviewGrowthPerDay * (0.4 + rng() * 1.4));
    points.push({
      date: isoDaysAgo(i),
      rating: Math.round(rating * 100) / 100,
      reviews: Math.max(0, reviews),
    });
  }
  points[points.length - 1] = { date: isoDaysAgo(0), rating: ratingNow, reviews: reviewsNow };
  return points;
}

export const COMPETITOR_HISTORY: Record<string, CompetitorHistoryPoint[]> = Object.fromEntries(
  COMPETITORS.map((c, i) => [c.id, generateCompetitorHistory(2000 + i, c.rating, c.reviewCount)])
);

export function getCompetitor(id: string): Competitor | undefined {
  return COMPETITORS.find((c) => c.id === id);
}

// ---------- Competitor events / notifications feed ----------

const EVENT_SEEDS: Omit<CompetitorEvent, "id">[] = [
  {
    competitorId: "technodom",
    type: "new_offer",
    productName: "Кондиционер LG P09SP2 9000 BTU Dual Inverter",
    productId: "ac-lg-p09sp2",
    detail: "Запустили промо «−15% при онлайн-оплате», совпадает по SKU",
    timestamp: isoDaysAgo(0) + "T09:12:00+05:00",
  },
  {
    competitorId: "mechta",
    type: "price_drop",
    productName: "Холодильник LG GA-B509CQZM",
    productId: "fridge-lg-ga-b509",
    detail: "Снизили цену на 18 000 ₸ (−3.9%), заняли позицию 1",
    timestamp: isoDaysAgo(0) + "T07:45:00+05:00",
  },
  {
    competitorId: "evrika",
    type: "out_of_stock",
    productName: "Смартфон Apple iPhone 15 128GB",
    productId: "phone-iphone-15",
    detail: "Товар ушёл из наличия во всех городах",
    timestamp: isoDaysAgo(1) + "T18:20:00+05:00",
  },
  {
    competitorId: "dns",
    type: "new_card",
    productName: "Стиральная машина LG F2J3NS0W",
    productId: "washer-lg-f2j3",
    detail: "Новая карточка конкурента обнаружена автопоиском по бренду/характеристикам",
    timestamp: isoDaysAgo(1) + "T14:02:00+05:00",
  },
  {
    competitorId: "halykmarket",
    type: "new_offer",
    productName: "Смартфон Samsung Galaxy S24 256GB",
    productId: "phone-galaxy-s24",
    detail: "Добавили бонус Halyk B +8% к покупке",
    timestamp: isoDaysAgo(2) + "T11:30:00+05:00",
  },
  {
    competitorId: "technodom",
    type: "price_hike",
    productName: "Телевизор Samsung UE55AU7200UXCE 55\" 4K",
    productId: "tv-samsung-au7200",
    detail: "Повысили цену на 6 000 ₸, наша позиция улучшилась до 1",
    timestamp: isoDaysAgo(2) + "T08:55:00+05:00",
  },
  {
    competitorId: "alser",
    type: "price_drop",
    productName: "Телевизор LG 55UR78006LB 55\" 4K",
    productId: "tv-lg-ur78006",
    detail: "Демпинг −4.5%, вышли на минимальную цену рынка",
    timestamp: isoDaysAgo(3) + "T16:10:00+05:00",
  },
  {
    competitorId: "mechta",
    type: "back_in_stock",
    productName: "Кондиционер Haier HSU-12HNM03/R2 12000 BTU",
    productId: "ac-haier-hsu12",
    detail: "Вернулся в наличие после 5 дней отсутствия",
    timestamp: isoDaysAgo(3) + "T10:40:00+05:00",
  },
  {
    competitorId: "dns",
    type: "new_offer",
    productName: "Холодильник Samsung RB33A32N0SA/WT",
    productId: "fridge-samsung-rb33",
    detail: "Комплект: холодильник + подарок (набор посуды)",
    timestamp: isoDaysAgo(4) + "T13:15:00+05:00",
  },
  {
    competitorId: "evrika",
    type: "price_drop",
    productName: "Кондиционер LG P09SP2 9000 BTU Dual Inverter",
    productId: "ac-lg-p09sp2",
    detail: "Снизили цену вслед за Technodom, разрыв с нами сократился до 1.2%",
    timestamp: isoDaysAgo(5) + "T09:05:00+05:00",
  },
  {
    competitorId: "alser",
    type: "new_card",
    productName: "Смартфон Apple iPhone 15 128GB",
    productId: "phone-iphone-15",
    detail: "Обнаружена карточка-дубль (другая комплектация), требует ручной проверки",
    timestamp: isoDaysAgo(6) + "T12:00:00+05:00",
  },
  {
    competitorId: "technodom",
    type: "out_of_stock",
    productName: "Стиральная машина Samsung WW70T4020CE",
    productId: "washer-samsung-ww70",
    detail: "Ушёл из наличия в Астане и Шымкенте",
    timestamp: isoDaysAgo(7) + "T15:48:00+05:00",
  },
];

export const COMPETITOR_EVENTS: CompetitorEvent[] = EVENT_SEEDS.map((e, i) => ({ ...e, id: `evt-${i + 1}` }));

export function eventsForCompetitor(competitorId: string): CompetitorEvent[] {
  return COMPETITOR_EVENTS.filter((e) => e.competitorId === competitorId);
}

const severityByEventType: Record<CompetitorEvent["type"], AppNotification["severity"]> = {
  new_offer: "warning",
  price_drop: "serious",
  price_hike: "good",
  out_of_stock: "good",
  back_in_stock: "warning",
  new_card: "warning",
};

const titleByEventType: Record<CompetitorEvent["type"], string> = {
  new_offer: "Новое предложение у конкурента",
  price_drop: "Конкурент снизил цену",
  price_hike: "Конкурент повысил цену",
  out_of_stock: "Конкурент ушёл из наличия",
  back_in_stock: "Конкурент вернулся в наличие",
  new_card: "Новая карточка конкурента",
};

export const NOTIFICATIONS: AppNotification[] = COMPETITOR_EVENTS.map((e, i) => ({
  id: `notif-${i + 1}`,
  title: `${titleByEventType[e.type]} · ${COMPETITORS.find((c) => c.id === e.competitorId)?.name}`,
  detail: `${e.productName} — ${e.detail}`,
  timestamp: e.timestamp,
  severity: severityByEventType[e.type],
  competitorId: e.competitorId,
  productId: e.productId,
  read: i > 3,
}));
