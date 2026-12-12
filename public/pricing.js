(function (root) {
  const products = {
    cleanser: { name: '植萃淨透全效潔顏乳 100ml', originalPrice: 580, singlePrice: 480 },
    serum: { name: '植萃賦活全效精華 100ml', originalPrice: 1580, singlePrice: 1280 },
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

  const pricing = { products, getOriginalTotal, getBundlePrice };
  root.ECLAT_PRICING = pricing;
  if (typeof module !== 'undefined' && module.exports) module.exports = pricing;
})(typeof window !== 'undefined' ? window : globalThis);
