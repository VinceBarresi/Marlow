export type CartItem = {
  sku: string;
  name: string;
  priceCents: number;
  quantity: number;
  available: number;
  lineTotalCents: number;
};

export type OrderSummary = {
  number: string;
  status: string;
  fulfillment: "ship" | "pickup";
  locationName: string | null;
  placedAt: string;
  totalCents: number;
  shipCity: string;
  shipRegion: string;
  customerEmail: string;
  lineCount: number;
};

export type OrderDetail = {
  number: string;
  status: string;
  fulfillment: "ship" | "pickup";
  location: { slug: string; name: string } | null;
  placedAt: string;
  subtotalCents: number;
  discountCents?: number;
  promoCode?: string | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shipTo: {
    name: string;
    line1: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  };
  lines: {
    sku: string;
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
  giftMessage: string | null;
  events: { status: string; note: string; createdAt: string; actorEmail: string | null }[];
  shipment: {
    carrier: string;
    service: string;
    trackingNumber: string;
    status: string;
    shippedAt: string;
    estimatedDelivery: string | null;
    deliveredAt: string | null;
    scans: { status: string; location: string; message: string; happenedAt: string }[];
  } | null;
};
