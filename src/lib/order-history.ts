import type { Order } from "@/models/types";
import { orderTotal } from "@/lib/money";

type HistoryOrder = Pick<Order, "created_at" | "status" | "price" | "quantity" | "currency">;

export function orderMonth(createdAt: string): string {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function filterOrdersByMonth<T extends HistoryOrder>(orders: T[], month: string): T[] {
  return month ? orders.filter((order) => orderMonth(order.created_at) === month) : orders;
}

export function historyRevenue(orders: HistoryOrder[]) {
  return orders.reduce(
    (totals, order) => {
      if (order.status === "terminado") {
        if (order.currency === "NIO") totals.NIO += orderTotal(order.price, order.quantity);
        if (order.currency === "USD") totals.USD += orderTotal(order.price, order.quantity);
      }
      return totals;
    },
    { NIO: 0, USD: 0 },
  );
}
