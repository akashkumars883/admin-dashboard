import Link from "next/link";
import { ArrowLeft, BadgeIndianRupee, CalendarDays, Hash, Package2 } from "lucide-react";
import { formatCurrency, formatOrderDate, getSettlementAmount } from "@/data/orders";
import { fetchOrderByOrderId } from "@/lib/orders-db";

const statusStyles = {
  Pending: "bg-amber-500/15 text-amber-300",
  Processing: "bg-sky-500/15 text-sky-300",
  Shipped: "bg-violet-500/15 text-violet-300",
  Delivered: "bg-emerald-500/15 text-emerald-300",
  Cancelled: "bg-red-500/15 text-red-300",
};

export default async function OrderDetailPage({ params }) {
  const { orderId } = await params;
  const order = await fetchOrderByOrderId(orderId);

  if (!order) {
    return (
      <div className="px-2 py-6">
        <div className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-6 text-center shadow-lg">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Order not found</h1>
          <p className="mt-2 text-sm text-gray-400">This order could not be found in Supabase.</p>
          <Link href="/orders" className="mt-4 inline-flex rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">Back to orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-2 py-3">
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <Link href="/orders" className="inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-gray-900 dark:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to orders
        </Link>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">Order Detail</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">{order.id}</h1>
            <p className="mt-2 text-sm text-gray-400">Exact values from the orders table.</p>
          </div>
          <span className={`inline-flex rounded-full px-4 py-2 text-sm font-medium ${statusStyles[order.status]}`}>
            {order.status}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Order Summary</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><Package2 className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Product Name</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.product}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><BadgeIndianRupee className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Selling Price</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{formatCurrency(order.price)}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><BadgeIndianRupee className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Settlement Amount</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{formatCurrency(getSettlementAmount(order))}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><Hash className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Quantity</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.quantity}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><Hash className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Delivery Tracking ID</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.deliveryTrackingId || "Not available"}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><Hash className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Return ID</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.returnId || "Not available"}</p>
            </div>
            <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
              <div className="flex items-center gap-3"><Hash className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">SKU ID</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.skuId || "Not available"}</p>
            </div>
            <div className="rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4 sm:col-span-2">
              <div className="flex items-center gap-3"><CalendarDays className="shrink-0 h-5 w-5 text-gray-900 dark:text-white" /><span className="text-sm text-gray-400">Order Date</span></div>
              <p className="mt-3 break-words text-xl font-semibold text-gray-900 dark:text-white">{formatOrderDate(order.date)}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Database Metadata</h2>
          <div className="mt-5 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
            <p className="text-sm text-gray-400">Database Row ID</p>
            <p className="mt-2 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.dbId}</p>
          </div>
          <div className="mt-4 rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-[#171717] p-4">
            <p className="text-sm text-gray-400">Created At</p>
            <p className="mt-2 break-words text-xl font-semibold text-gray-900 dark:text-white">{order.createdAt ? formatOrderDate(order.createdAt) : "Not available"}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
