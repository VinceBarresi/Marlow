export type SaleResponseModel = {
  active: boolean;
  endsAt: string;
  label: string;
};

export const saleResponseShape = {
  active: true,
  endsAt: "2026-01-01T00:00:00.000Z",
  label: "Weekend flash sale",
} satisfies SaleResponseModel;
