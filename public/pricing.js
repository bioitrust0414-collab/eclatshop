(function (root) {
  const freeShippingThreshold = 1000;
  const standardShippingFee = 80;
  const products = {
    cleanser: { name: '植萃淨透全效潔顏乳 100ml', originalPrice: 580, singlePrice: 480 },
    serum: { name: '植萃賦活全效精華 80ml', originalPrice: 1000, singlePrice: 1000 },
    cream: { name: '植萃全效柔潤修護霜 30ml', originalPrice: 1180, singlePrice: 980 }
  };

  function getOriginalTotal(productIds) {
    if (!Array.isArray(productIds) || productIds.some(id => !products[id])) {
      throw new Error('未知商品組合');
    }
    return productIds.reduce((total, id) => total + products[id].originalPrice, 0);
  }

  function getBundlePrice(productIds) {
    const count = productIds.length;
    if (count !== 2 && count !== 3) throw new Error('組合限兩件或三件');
    const discountRate = count === 2 ? 0.8 : 0.75;
    return Math.round(getOriginalTotal(productIds) * discountRate);
  }

  function getShippingCost(subtotal) {
    if (!Number.isFinite(subtotal) || subtotal < 0) throw new Error('無效商品小計');
    return subtotal >= freeShippingThreshold ? 0 : standardShippingFee;
  }

  const pricing = { products, getOriginalTotal, getBundlePrice, freeShippingThreshold, getShippingCost };
  root.ECLAT_PRICING = pricing;
  if (typeof module !== 'undefined' && module.exports) module.exports = pricing;
})(typeof window !== 'undefined' ? window : globalThis);
