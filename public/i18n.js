(() => {
  const supportedLocales = new Set(['zh-Hant', 'vi', 'en', 'ja', 'fr']);
  const localeLabels = {
    'zh-Hant': '繁體中文',
    vi: 'Tiếng Việt',
    en: 'English',
    ja: '日本語',
    fr: 'Français'
  };
  const dynamicWords = {
    en: { '雙件組': 'Two-item set', '已加入購物車': 'Added to cart' },
    vi: { '雙件組': 'Bộ đôi', '已加入購物車': 'Đã thêm vào giỏ hàng' },
    ja: { '雙件組': '2点セット', '已加入購物車': 'カートに追加しました' },
    fr: { '雙件組': 'Duo', '已加入購物車': 'Ajouté au panier' }
  };
  const toastWrapper = {
    en: ['Added “', '” to your cart'],
    vi: ['Đã thêm “', '” vào giỏ hàng'],
    ja: ['「', '」をカートに追加しました'],
    fr: ['« ', ' » ajouté au panier']
  };
  const metaDescriptions = {
    'zh-Hant': 'ÉCLAT 艾克拉植萃賦活全效精華 80ml，NT$1,000。結合傳明酸、維生素 C 糖苷、維生素 A 醇與膠原蛋白，為日常帶來亮白提亮、保濕潤澤與細緻膚感；台灣本島滿 NT$1,000 免運。',
    en: 'ÉCLAT Botanical Revitalizing Serum, 80ml, NT$1,000. Featuring tranexamic acid, vitamin C glucoside, retinol and collagen for a daily routine focused on radiance, hydration and a refined skin feel. Free shipping applies to Taiwan main-island orders of NT$1,000 or more.',
    vi: 'Tinh chất dưỡng da thực vật ÉCLAT 80ml, NT$1.000. Kết hợp tranexamic acid, dẫn xuất vitamin C, retinol và collagen, hướng đến vẻ rạng rỡ, ẩm mượt và cảm giác da mịn màng. Ưu đãi miễn phí vận chuyển áp dụng cho đơn hàng từ NT$1.000 tại đảo chính Đài Loan.',
    ja: 'ÉCLAT 植物由来美容液 80ml、NT$1,000。トラネキサム酸、ビタミンC誘導体、レチノール、コラーゲンを配合し、明るい印象、うるおい、なめらかな肌触りを目指す日常ケアに。台湾本島では NT$1,000 以上のご注文で送料無料。',
    fr: 'Sérum botanique ÉCLAT, 80 ml, NT$1,000. Avec acide tranexamique, dérivé de vitamine C, rétinol et collagène, pour une routine axée sur l’éclat, l’hydratation et un toucher plus lisse. Livraison offerte dès NT$1,000 sur l’île principale de Taïwan.'
  };

  const textCache = new WeakMap();
  const attributeCache = new WeakMap();
  const dictionaries = new Map();
  let activeLocale = 'zh-Hant';
  let observer;
  let translating = false;

  function normalizedDictionary(dictionary) {
    const out = Object.create(null);
    for (const [source, target] of Object.entries(dictionary || {})) {
      out[source] = target;
      const trimmed = source.trim();
      if (trimmed && out[trimmed] === undefined) out[trimmed] = target.trim();
    }
    return out;
  }

  function translateSource(source, locale = activeLocale) {
    if (locale === 'zh-Hant') return source;
    const dictionary = dictionaries.get(locale);
    if (!dictionary) return source;
    if (dictionary[source] !== undefined) return dictionary[source];

    const combined = { ...dictionary, ...(dynamicWords[locale] || {}) };
    const keys = Object.keys(combined)
      .filter(key => key.length > 1 && source.includes(key))
      .sort((a, b) => b.length - a.length);
    if (!keys.length) return source;
    const pattern = new RegExp(keys.map(escapeRegExp).join('|'), 'g');
    return source.replace(pattern, match => combined[match] ?? match);
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function translateTextNode(node, locale = activeLocale) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, noscript')) return;
    if (!textCache.has(node)) textCache.set(node, node.nodeValue);
    const original = textCache.get(node);
    const leading = (original.match(/^\s*/) || [''])[0];
    const trailing = (original.match(/\s*$/) || [''])[0];
    const content = original.slice(leading.length, original.length - trailing.length || undefined);
    const translated = translateSource(content, locale);
    const result = `${leading}${translated}${trailing}`;
    if (node.nodeValue !== result) node.nodeValue = result;
  }

  function translateAttributes(root, locale = activeLocale) {
    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE && root.matches('[alt], [aria-label], [title]')) elements.push(root);
    if (root.querySelectorAll) elements.push(...root.querySelectorAll('[alt], [aria-label], [title]'));
    for (const element of elements) {
      if (!attributeCache.has(element)) attributeCache.set(element, {
        alt: element.getAttribute('alt'),
        'aria-label': element.getAttribute('aria-label'),
        title: element.getAttribute('title')
      });
      const originals = attributeCache.get(element);
      for (const attribute of ['alt', 'aria-label', 'title']) {
        const original = originals[attribute];
        if (original !== null && original !== undefined) {
          element.setAttribute(attribute, translateSource(original, locale));
        }
      }
    }
  }

  function translateSubtree(root, locale = activeLocale) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root, locale);
      return;
    }
    if (root.nodeType === Node.ELEMENT_NODE && root.matches('script, style, noscript')) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateTextNode(node, locale);
    translateAttributes(root, locale);
  }

  function updateMetadata(locale) {
    const description = metaDescriptions[locale] || metaDescriptions['zh-Hant'];
    const descriptionTag = document.querySelector('meta[name="description"]');
    const ogDescriptionTag = document.querySelector('meta[property="og:description"]');
    const ogTitleTag = document.querySelector('meta[property="og:title"]');
    if (descriptionTag) descriptionTag.content = description;
    if (ogDescriptionTag) ogDescriptionTag.content = description;
    if (ogTitleTag) ogTitleTag.content = document.title;
  }

  function applyLocale(locale) {
    activeLocale = locale;
    document.documentElement.lang = locale;
    translateSubtree(document.documentElement, locale);
    updateMetadata(locale);
    const selector = document.getElementById('language-select');
    if (selector && selector.value !== locale) selector.value = locale;
    try { localStorage.setItem('eclat-language', locale); } catch (_) { /* Storage may be disabled. */ }
    window.dispatchEvent(new CustomEvent('eclat:localechange', { detail: { locale } }));
  }

  async function loadLocale(locale) {
    if (locale === 'zh-Hant') {
      applyLocale(locale);
      return;
    }
    if (!dictionaries.has(locale)) {
      const response = await fetch(`./locales/${locale}.json`, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`Unable to load ${locale} locale (${response.status})`);
      const raw = await response.json();
      dictionaries.set(locale, normalizedDictionary(raw));
    }
    applyLocale(locale);
  }

  function installToastLocalization() {
    const originalShowToast = window.showToast;
    if (typeof originalShowToast !== 'function') return;
    window.showToast = function (message) {
      if (activeLocale !== 'zh-Hant' && typeof message === 'string' && message.startsWith('已加入「') && message.endsWith('」')) {
        const name = message.slice(4, -1);
        const [prefix, suffix] = toastWrapper[activeLocale] || ['', ''];
        return originalShowToast(`${prefix}${translateSource(name, activeLocale)}${suffix}`);
      }
      return originalShowToast(translateSource(message, activeLocale));
    };
  }

  function install() {
    const selector = document.getElementById('language-select');
    if (selector) {
      selector.addEventListener('change', async event => {
        const requested = event.target.value;
        if (!supportedLocales.has(requested)) return;
        selector.disabled = true;
        try {
          await loadLocale(requested);
        } catch (error) {
          console.error('ÉCLAT language file could not be loaded:', error);
          selector.value = activeLocale;
        } finally {
          selector.disabled = false;
        }
      });
    }

    installToastLocalization();
    if (observer) observer.disconnect();
    observer = new MutationObserver(records => {
      if (translating) return;
      translating = true;
      for (const record of records) {
        if (record.type === 'childList') {
          record.addedNodes.forEach(node => translateSubtree(node, activeLocale));
        }
      }
      translating = false;
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    let saved = 'zh-Hant';
    try {
      const candidate = localStorage.getItem('eclat-language');
      if (candidate && supportedLocales.has(candidate)) saved = candidate;
    } catch (_) { /* Use Traditional Chinese when Storage is unavailable. */ }
    if (selector) selector.value = saved;
    loadLocale(saved).catch(error => {
      console.error('ÉCLAT language initialization failed:', error);
      applyLocale('zh-Hant');
    });
  }

  window.ECLAT_I18N = {
    get activeLocale() { return activeLocale; },
    labels: localeLabels,
    translate: translateSource,
    setLocale: loadLocale
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
