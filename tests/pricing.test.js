const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../public/pricing.js');

test('三種不同品項雙件組按原價合計八折計算', () => {
  assert.equal(pricing.getBundlePrice(['cleanser', 'serum']), 1728);
  assert.equal(pricing.getBundlePrice(['cleanser', 'cream']), 1408);
  assert.equal(pricing.getBundlePrice(['serum', 'cream']), 2208);
});

test('三件組按原價合計七五折計算', () => {
  assert.equal(pricing.getOriginalTotal(['cleanser', 'serum', 'cream']), 3340);
  assert.equal(pricing.getBundlePrice(['cleanser', 'serum', 'cream']), 2505);
});

test('只接受有效商品及雙件或三件組', () => {
  assert.throws(() => pricing.getBundlePrice(['cleanser']), /限兩件或三件/);
  assert.throws(() => pricing.getBundlePrice(['cleanser', 'unknown']), /未知商品組合/);
});
