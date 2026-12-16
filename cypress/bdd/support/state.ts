export type JsonResponse = Cypress.Response<Record<string, unknown>>;

export const state = {
  email: "",
  sku: "",
  productName: "",
  orderNumber: "",
  reviewId: "",
  paymentMethodId: "",
  trackingNumber: "",
  accessToken: "",
  last: undefined as JsonResponse | undefined,
};

export function resetState() {
  state.email = "";
  state.sku = "";
  state.productName = "";
  state.orderNumber = "";
  state.reviewId = "";
  state.paymentMethodId = "";
  state.trackingNumber = "";
  state.accessToken = "";
  state.last = undefined;
}
