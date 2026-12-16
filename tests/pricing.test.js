const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../public/pricing.js');

test('精華單品為 80ml、NT$1,000', () => {
  assert.equal(pricing.products.serum.name, '植萃賦活全效精華 80ml');
  assert.equal(pricing.products.serum.singlePrice, 1000);
  assert.equal(pricing.products.serum.originalPrice, 1000);
});

test('三種不同品項雙件組按原價合計八折計算', () => {
  assert.equal(pricing.getBundlePrice(['cleanser', 'serum']), 1264);
  assert.equal(pricing.getBundlePrice(['cleanser', 'cream']), 1408);
  assert.equal(pricing.getBundlePrice(['serum', 'cream']), 1744);
});

test('三件組按更新後原價合計七五折計算', () => {
  assert.equal(pricing.getOriginalTotal(['cleanser', 'serum', 'cream']), 2760);
  assert.equal(pricing.getBundlePrice(['cleanser', 'serum', 'cream']), 2070);
});

test('台灣本島商品小計滿 NT$1,000 免運，未達門檻收 NT$80', () => {
  assert.equal(pricing.freeShippingThreshold, 1000);
  assert.equal(pricing.getShippingCost(999), 80);
  assert.equal(pricing.getShippingCost(1000), 0);
  assert.equal(pricing.getShippingCost(2070), 0);
  assert.throws(() => pricing.getShippingCost(-1), /無效商品小計/);
});

test('只接受有效商品及雙件或三件組', () => {
  assert.throws(() => pricing.getBundlePrice(['cleanser']), /限兩件或三件/);
  assert.throws(() => pricing.getBundlePrice(['cleanser', 'unknown']), /未知商品組合/);
});
