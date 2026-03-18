export const ORDER_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

export const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export const getSettlementAmount = (order) =>
  Number(order?.settlementAmount ?? order?.price ?? 0);

const isFinancialOrder = (order) => order?.status !== "Cancelled";

const normalizeMatchValue = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

export const getMatchedInventoryItem = (order, inventory = []) => {
  const orderSku = normalizeMatchValue(order?.skuId);
  const orderProduct = normalizeMatchValue(order?.product);

  return (
    inventory.find((item) => normalizeMatchValue(item?.sku) === orderSku && orderSku) ??
    inventory.find((item) => normalizeMatchValue(item?.name) === orderProduct && orderProduct) ??
    null
  );
};

export const getOrderFinancials = (order, inventory = [], settings = null) => {
  let settlementAmount = isFinancialOrder(order) ? getSettlementAmount(order) : 0;
  const marketplace = order?.marketplace || "Direct";
  
  // If we have settings and the settlement seems to be raw price (not yet settled),
  // apply the marketplace fee from settings.
  if (settings && settings.marketplaceFees && isFinancialOrder(order)) {
    const feePercent = settings.marketplaceFees[marketplace.toLowerCase()] || 0;
    // If settlement equals price, it likely needs the fee deducted (newly synced orders)
    if (settlementAmount === Number(order?.price || 0) && feePercent > 0) {
      settlementAmount = settlementAmount * (1 - feePercent / 100);
    }
  }

  const matchedInventory = getMatchedInventoryItem(order, inventory);
  const unitCost = Number(matchedInventory?.costPrice ?? 0);
  
  // Apply product-specific shipping fee from settings if available
  let shippingFee = 0;
  if (settings && settings.shippingFees && matchedInventory && isFinancialOrder(order)) {
    shippingFee = Number(settings.shippingFees[matchedInventory.id] || 0);
  }

  const estimatedCost = isFinancialOrder(order) ? (unitCost * Number(order?.quantity ?? 0)) + shippingFee : 0;
  const net = settlementAmount - estimatedCost;

  return {
    settlementAmount,
    estimatedCost,
    net,
    profit: net > 0 ? net : 0,
    loss: net < 0 ? Math.abs(net) : 0,
  };
};

export const formatOrderDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

export const getMonthKey = (dateValue) => {
  const date = new Date(dateValue);
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
};

export const formatMonthLabel = (monthKey) => {
  const [year, month] = monthKey.split("-");
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(Number(year), Number(month) - 1, 1));
};

export const getAvailableMonths = (orders) =>
  [...new Set(orders.map((order) => getMonthKey(order.date)))].sort((a, b) =>
    b.localeCompare(a)
  );

export const filterOrdersByMonth = (orders, monthKey) => {
  if (!monthKey || monthKey === "all") {
    return orders;
  }

  return orders.filter((order) => getMonthKey(order.date) === monthKey);
};

export const getOrderStats = (orders, inventory = [], settings = null) => {
  const totalSettlement = orders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount,
    0
  );
  const totalEstimatedCost = orders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).estimatedCost,
    0
  );
  const totalProfit = orders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).profit,
    0
  );
  const totalLoss = orders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).loss,
    0
  );
  const totalUnits = orders.reduce((sum, order) => sum + order.quantity, 0);
  const pendingOrders = orders.filter((order) =>
    ["Pending", "Processing", "Shipped"].includes(order.status)
  ).length;
  const deliveredOrders = orders.filter((order) => order.status === "Delivered").length;
  const cancelledOrders = orders.filter((order) => order.status === "Cancelled").length;

  return {
    totalOrders: orders.length,
    totalRevenue: totalSettlement,
    totalSettlement,
    totalEstimatedCost,
    totalProfit,
    totalLoss,
    totalUnits,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
  };
};

export const getDashboardMetrics = (orders, inventory = [], settings = null) => {
  const stats = getOrderStats(orders, inventory, settings);
  const today = orders.reduce(
    (latest, order) => (order.date > latest ? order.date : latest),
    orders[0]?.date ?? null
  );
  const todayOrders = orders.filter((order) => order.date === today);
  const todayRevenue = todayOrders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount,
    0
  );
  const returnOrders = orders.filter((order) => order.status === "Cancelled").length;
  const deliveredRevenue = orders
    .filter((order) => order.status === "Delivered")
    .reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount, 0);
  const averageOrderValue =
    stats.totalOrders === 0 ? 0 : Math.round((stats.totalSettlement / stats.totalOrders) * 100) / 100;

  return {
    ...stats,
    today,
    todayOrders: todayOrders.length,
    todayRevenue,
    returnOrders,
    deliveredRevenue,
    averageOrderValue,
    fulfillmentRate:
      stats.totalOrders === 0
        ? 0
        : Math.round((stats.deliveredOrders / stats.totalOrders) * 1000) / 10,
    returnRate:
      stats.totalOrders === 0
        ? 0
        : Math.round((returnOrders / stats.totalOrders) * 1000) / 10,
  };
};

export const getSalesTrendData = (orders, inventory = [], settings = null) => {
  const grouped = orders.reduce((acc, order) => {
    if (!acc[order.date]) {
      acc[order.date] = { date: order.date, sales: 0, orders: 0 };
    }

    acc[order.date].sales += getOrderFinancials(order, inventory, settings).settlementAmount;
    if (isFinancialOrder(order)) {
      acc[order.date].orders += 1;
    }
    return acc;
  }, {});

  return Object.values(grouped)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-31)
    .map((item) => ({
      day: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(
        new Date(item.date)
      ),
      sales: item.sales,
      orders: item.orders,
    }));
};

export const getProfitOverviewData = (orders, inventory = [], settings = null) => {
  const grouped = orders.reduce((acc, order) => {
    const month = new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "2-digit",
    }).format(new Date(order.date));

    if (!acc[month]) {
      acc[month] = {
        month,
        settlement: 0,
        cost: 0,
        profit: 0,
        loss: 0,
      };
    }

    const financials = getOrderFinancials(order, inventory, settings);
    acc[month].settlement += financials.settlementAmount;
    acc[month].cost += financials.estimatedCost;
    acc[month].profit += financials.profit;
    acc[month].loss += financials.loss;
    return acc;
  }, {});

  return Object.values(grouped);
};

export const getMonthlyRevenueTrend = (orders, inventory = [], limit = 6, settings = null) => {
  const grouped = orders.reduce((acc, order) => {
    const monthKey = getMonthKey(order.date);

    if (!acc[monthKey]) {
      acc[monthKey] = {
        monthKey,
        month: new Intl.DateTimeFormat("en-IN", {
          month: "short",
          year: "2-digit",
        }).format(new Date(order.date)),
        settlement: 0,
        cost: 0,
        profit: 0,
        loss: 0,
      };
    }

    const financials = getOrderFinancials(order, inventory, settings);
    acc[monthKey].settlement += financials.settlementAmount;
    acc[monthKey].cost += financials.estimatedCost;
    acc[monthKey].profit += financials.profit;
    acc[monthKey].loss += financials.loss;
    return acc;
  }, {});

  return Object.values(grouped)
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .slice(-limit)
    .map(({ month, settlement, cost, profit, loss }) => ({ month, settlement, cost, profit, loss }));
};

export const getOrderStatusData = (orders) => {
  const totalOrders = orders.length || 1;

  return ORDER_STATUSES.map((status) => {
    const count = orders.filter((order) => order.status === status).length;
    return {
      status,
      value: Math.round((count / totalOrders) * 100),
    };
  }).filter((item) => item.value > 0);
};

export const getRecentOrders = (orders, limit = 5) =>
  [...orders]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, limit)
    .map((order) => ({
      id: `#${order.id}`,
      customer: order.product,
      date: formatOrderDate(order.date),
      amount: formatCurrency(getSettlementAmount(order)),
      status: order.status,
    }));

export const getTopProducts = (orders, inventory = [], limit = 4, settings = null) => {
  const grouped = orders.reduce((acc, order) => {
    if (!acc[order.product]) {
      acc[order.product] = {
        name: order.product,
        units: 0,
        revenue: 0,
      };
    }

    acc[order.product].units += order.quantity;
    acc[order.product].revenue += getOrderFinancials(order, inventory, settings).settlementAmount;
    return acc;
  }, {});

  const totalRevenue =
    orders.reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount, 0) || 1;

  return Object.values(grouped)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
    .map((product) => ({
      name: product.name,
      units: product.units,
      revenue: formatCurrency(product.revenue),
      growth: `${Math.round((product.revenue / totalRevenue) * 100)}% share`,
    }));
};

export const getSettlementItems = (orders, inventory = [], settings = null) => {
  const deliveredRevenue = orders
    .filter((order) => order.status === "Delivered")
    .reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount, 0);
  const openRevenue = orders
    .filter((order) => ["Pending", "Processing", "Shipped"].includes(order.status))
    .reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount, 0);
  const estimatedCost = orders.reduce(
    (sum, order) => sum + getOrderFinancials(order, inventory, settings).estimatedCost,
    0
  );
  const totalLoss = orders.reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).loss, 0);

  return [
    {
      key: "credited",
      label: "Delivered Settlement",
      amount: formatCurrency(deliveredRevenue),
      note: "Cancelled orders excluded",
    },
    {
      key: "pending",
      label: "Open Settlement",
      amount: formatCurrency(openRevenue),
      note: "Pending, processing, and shipped",
    },
    {
      key: "deductions",
      label: "Estimated Cost + Loss",
      amount: formatCurrency(estimatedCost + totalLoss),
      note: "Cost price basis, cancelled excluded",
    },
  ];
};

export const getInventoryAlerts = (orders, limit = 4) => {
  const grouped = orders.reduce((acc, order) => {
    acc[order.product] = (acc[order.product] ?? 0) + order.quantity;
    return acc;
  }, {});

  return Object.entries(grouped)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([product, units]) => {
      const stockLeft = Math.max(6, 100 - units);
      const level = stockLeft <= 12 ? "critical" : stockLeft <= 25 ? "warning" : "stable";

      return {
        product,
        stockLeft,
        level,
        message:
          level === "critical"
            ? "Highest ordered product volume"
            : level === "warning"
              ? "Strong product demand"
              : "Stable product demand",
      };
    });
};
