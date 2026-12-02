export const reviewRequestModel = {
  rating: 4,
  body: "Soft and warm.",
} satisfies { rating: number; body: string };

export const reviewResourceKeys = ["review"] as const;
export const createdReviewKeys = ["body", "hidden", "id", "rating"] as const;
export const reviewListKeys = ["average", "count", "reviews"] as const;
export const listedReviewKeys = ["author", "body", "createdAt", "hidden", "id", "rating"] as const;
export const hideBodyKeys = ["hidden", "id"] as const;
export const reviewErrorKeys = ["error"] as const;

export const notPurchasedError = {
  error: "You can review a product after you buy it.",
} satisfies { error: string };

export const invalidReviewError = {
  error: "Send a rating from 1 to 5 and a short review.",
} satisfies { error: string };

export const duplicateReviewError = {
  error: "You already reviewed this product.",
} satisfies { error: string };

export const postedReview = {
  ...reviewRequestModel,
  hidden: false,
} satisfies { rating: number; body: string; hidden: boolean };
