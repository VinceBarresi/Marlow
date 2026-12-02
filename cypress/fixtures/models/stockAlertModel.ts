export const stockAlertBodyKeys = ["sku", "waiting"] as const;

export const receiveBodyKeys = ["available", "notified", "received", "sku"] as const;

export const notificationsBodyKeys = ["notifications"] as const;

export const noticeKeys = ["body", "createdAt", "id", "kind", "readAt", "sku", "title"] as const;

export const stockAlertWaiting = {
  waiting: true,
} satisfies { waiting: boolean };

export function backInStockNotice(name: string, sku: string) {
  return {
    kind: "back_in_stock" as const,
    title: `${name} is back in stock`,
    body: `${name} (${sku}) is available again.`,
    sku,
    readAt: null,
  };
}
