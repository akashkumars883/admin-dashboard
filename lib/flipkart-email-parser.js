// This parses the plain text of a Flipkart "New Order" email to extract details.

export const parseFlipkartOrderEmail = (text) => {
  if (!text) return null;

  // Expected Flipkart Email Structure often has these markers, but plain text can vary.
  // We'll use robust Regex patterns to find key fields.

  const orderIdMatch = text.match(/Order ID:\s*([A-Za-z0-9-]+)/i) || text.match(/OD\d+/);
  const orderId = orderIdMatch ? orderIdMatch[1] || orderIdMatch[0] : null;

  if (!orderId) {
    console.warn("Could not find Flipkart Order ID in text");
    return null;
  }

  // Attempt to find product name - usually follows "Product:" or is a prominent line
  // We'll look for SKU or Product markers
  const productMatch = text.match(/Product(?:\s*Name)?:\s*(.+)/i);
  let productName = productMatch ? productMatch[1].trim() : "Unknown Flipkart Product";

  const skuMatch = text.match(/SKU(?:\s*ID)?:\s*([A-Za-z0-9_-]+)/i);
  const sku = skuMatch ? skuMatch[1].trim() : null;

  // Price/Total
  // Try to find "Total Amount:", "Amount:", "Total:", or ₹ followed by digits
  const priceMatch = text.match(/(?:Total(?: Amount)?|Price|Amount)\s*[:=]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{2})?)/i) 
    || text.match(/(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{2})?)/i);
  
  let totalAmount = 0;
  if (priceMatch && priceMatch[1]) {
    totalAmount = parseFloat(priceMatch[1].replace(/,/g, ""));
  }

  // Quantity
  const qtyMatch = text.match(/Qt(?:y|uantity)\s*[:=-]?\s*(\d+)/i);
  const quantity = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

  // Fallbacks for missing data
  if (productName === "Unknown Flipkart Product" && sku) {
    productName = `Product SKU: ${sku}`;
  }

  return {
    marketplace_order_id: orderId,
    marketplace: 'flipkart',
    product_name: productName,
    sku: sku || "UNKNOWN_SKU",
    total_amount: totalAmount,
    quantity: quantity,
    status: 'new',
    // Defaulting date to now, but ideally extracted from email date header
    order_date: new Date().toISOString(), 
  };
};
