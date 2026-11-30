export type WishlistItemModel = {
  sku: string;
  name: string;
  priceCents: number;
  available: number;
};

export type WishlistResponseModel = {
  items: WishlistItemModel[];
  total: number;
};

export const emptyWishlistModel = {
  items: [] as WishlistItemModel[],
  total: 0,
} satisfies WishlistResponseModel;
