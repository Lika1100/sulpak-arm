export type Marketplace = {
  id: string;
  name: string;
  enabled: boolean;
};

export type City = {
  id: string;
  name: string;
};

export type Competitor = {
  id: string;
  name: string;
  cabinetName: string;
  initials: string;
  seriesColor: "series-1" | "series-2" | "series-3" | "series-4" | "series-5" | "series-6" | "series-7";
  rating: number;
  ratingDelta30d: number;
  reviewCount: number;
  reviewDelta30d: number;
  citiesCovered: number;
  categoriesCovered: string[];
  skuOverlap: number;
  onKaspiSince: string;
};

export type CompetitorHistoryPoint = {
  date: string;
  rating: number;
  reviews: number;
};

export type CompetitorEventType = "new_offer" | "price_drop" | "price_hike" | "out_of_stock" | "back_in_stock" | "new_card";

export type CompetitorEvent = {
  id: string;
  competitorId: string;
  type: CompetitorEventType;
  productName: string;
  productId?: string;
  detail: string;
  timestamp: string;
};

export type CategoryNode = {
  id: string;
  name: string;
  children?: CategoryNode[];
  productIds?: string[];
};

export type PricePoint = {
  date: string;
  ourPrice: number;
  minPrice: number;
  promoPrice?: number;
  competitors: Record<string, number | null>;
  /** «Коридор рынка» за день/интервал — от самой низкой до самой высокой цены карточки. */
  bandLow?: number;
  bandHigh?: number;
};

export type Product = {
  id: string;
  sku: string;
  article1c: string;
  name: string;
  brand: string;
  categoryPath: string[];
  ourPrice: number;
  rrp?: number;
  rank: number;
  rankDelta7d: number;
  minCompetitorPrice: number;
  minCompetitorName: string;
  trackedCompetitorIds: string[];
  hasPromo: boolean;
  promoLabel?: string;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  history: PricePoint[];
};

export type NotificationSeverity = "good" | "warning" | "serious" | "critical";

export type AppNotification = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: NotificationSeverity;
  competitorId?: string;
  productId?: string;
  read: boolean;
};
