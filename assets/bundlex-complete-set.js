function getBundlexRootNodes(scope) {
  const root = scope || document;
  const wrappers = [...root.querySelectorAll('.bx-widget-wrapper')].filter((el) => {
    return !el.parentElement || !el.parentElement.closest('.bx-widget-wrapper');
  });
  if (wrappers.length) return wrappers;
  return [...root.querySelectorAll('.bx-widget-container, .bx-widget')].filter((el) => {
    return (
      !el.parentElement ||
      !el.parentElement.closest('.bx-widget-wrapper, .bx-widget-container, .bx-widget')
    );
  });
}

function getBundlexSlot() {
  return document.getElementById('BundlexPage');
}

function isBundlexOfferSelected(offer) {
  return (
    !!offer &&
    (offer.classList.contains('bx-active') || offer.getAttribute('aria-checked') === 'true')
  );
}

function clickBundlexOffer(offer) {
  if (!offer || isBundlexOfferSelected(offer)) return !!offer;
  const previousDisplay = offer.style.display;
  offer.style.setProperty('display', 'block', 'important');
  offer.click();
  if (previousDisplay) offer.style.display = previousDisplay;
  else offer.style.removeProperty('display');
  return true;
}

window.selectBundlexCompleteOffer = function selectBundlexCompleteOffer() {
  const root = getBundlexSlot();
  if (!root) return false;
  const complete =
    root.querySelector('.js-bx-offer:has(.bx-bundle-products)') ||
    root.querySelector('.js-bx-offer[data-offer-key="1"]');
  return clickBundlexOffer(complete);
};

window.selectBundlexSingleOffer = function selectBundlexSingleOffer() {
  const root = getBundlexSlot();
  if (!root) return false;
  const single =
    root.querySelector('.js-bx-offer:not(:has(.bx-bundle-products))') ||
    root.querySelector('.js-bx-offer[data-offer-key="0"]');
  return clickBundlexOffer(single);
};

window.initBundlexPageWidget = function initBundlexPageWidget() {
  const slot = getBundlexSlot();
  if (!slot) return;

  const mount = document.getElementById('BundlexPage-Mount');
  if (mount && !getBundlexRootNodes(slot)[0]) {
    const widget = getBundlexRootNodes().find((el) => !el.closest('#BundlexPage'));
    if (widget) {
      const button = document.getElementById('BundlexPage-Add');
      if (button) slot.insertBefore(widget, button);
      else slot.appendChild(widget);
    }
  }

  if (!window.__bundlexAddingComplete) window.selectBundlexSingleOffer();

  const grid = slot.querySelector('.bx-bundle-products, .bx-bundle-grid');
  if (grid) {
    const stacked = window.matchMedia('(max-width: 749px)').matches;
    grid.style.setProperty('--bx-bundle-cols', stacked ? '1' : '2');
    grid.style.gridTemplateColumns = stacked ? '1fr' : '';
  }
};

window.submitBundlexProductForm = function submitBundlexProductForm() {
  window.__bundlexAddingComplete = true;
  window.selectBundlexCompleteOffer();
  const form =
    document.querySelector('#MainContent product-form form[action*="/cart/add"]') ||
    document.querySelector('#MainContent form[action*="/cart/add"] [name="add"]')?.form;
  if (!form) {
    window.__bundlexAddingComplete = false;
    return false;
  }
  const submit =
    form.querySelector('[name="add"]') ||
    form.querySelector('.product-form__submit') ||
    form.querySelector('button[type="submit"]');
  const send = () => {
    if (submit) submit.click();
    else if (typeof form.requestSubmit === 'function') form.requestSubmit();
    else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    setTimeout(() => {
      window.__bundlexAddingComplete = false;
      window.selectBundlexSingleOffer();
    }, 400);
  };
  setTimeout(send, 50);
  return true;
};

document.addEventListener(
  'click',
  (event) => {
    const pageAdd = event.target.closest('#BundlexPage-Add');
    if (pageAdd) {
      event.preventDefault();
      event.stopPropagation();
      window.submitBundlexProductForm();
      return;
    }

    if (window.__bundlexAddingComplete) return;

    const mainAdd = event.target.closest(
      '#MainContent [name="add"], #MainContent .product-form__submit, #MainContent form[action*="/cart/add"] button[type="submit"]'
    );
    if (mainAdd) window.selectBundlexSingleOffer();
  },
  true
);

document.addEventListener(
  'submit',
  (event) => {
    if (window.__bundlexAddingComplete) return;
    if (!event.target.closest('#MainContent form[action*="/cart/add"]')) return;
    window.selectBundlexSingleOffer();
  },
  true
);

[400, 800, 1600, 3000, 5000].forEach((delay) => {
  setTimeout(() => window.initBundlexPageWidget(), delay);
});
