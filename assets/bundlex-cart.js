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

function getBundlexParking() {
  return document.getElementById('BundlexWidgetParking');
}

function getBundlexSlot() {
  return document.getElementById('CartDrawer-BundleX-Mount') || document.getElementById('CartDrawer-BundleX');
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

function widgetRoot() {
  return document.getElementById('CartDrawer-BundleX') || getBundlexParking();
}

function completeOfferIn(root) {
  if (!root) return null;
  return (
    root.querySelector('.js-bx-offer:has(.bx-bundle-products)') ||
    root.querySelector('.js-bx-offer[data-offer-key="1"]')
  );
}

function singleOfferIn(root) {
  if (!root) return null;
  return (
    root.querySelector('.js-bx-offer:not(:has(.bx-bundle-products))') ||
    root.querySelector('.js-bx-offer[data-offer-key="0"]')
  );
}

window.selectBundlexCompleteOffer = function selectBundlexCompleteOffer() {
  return clickBundlexOffer(completeOfferIn(widgetRoot()));
};

window.selectBundlexSingleOffer = function selectBundlexSingleOffer() {
  return clickBundlexOffer(singleOfferIn(widgetRoot()));
};

window.parkBundlexWidget = function parkBundlexWidget() {
  const parking = getBundlexParking();
  const widget = getBundlexRootNodes(document.getElementById('CartDrawer-BundleX'))[0];
  if (!parking || !widget || parking.contains(widget)) return;
  parking.appendChild(widget);
};

window.restoreBundlexWidget = function restoreBundlexWidget() {
  const parking = getBundlexParking();
  const slot = getBundlexSlot();
  const drawer = document.getElementById('CartDrawer-BundleX');
  if (!slot) return;

  const widgets = getBundlexRootNodes();
  const widget =
    widgets.find((el) => parking && parking.contains(el)) ||
    widgets.find((el) => drawer && drawer.contains(el)) ||
    widgets[0];
  if (!widget) return;

  widgets.forEach((el) => {
    if (el !== widget) el.remove();
  });

  if (widget.parentElement !== slot) slot.appendChild(widget);
  if (!window.__bundlexAddingComplete) window.selectBundlexSingleOffer();

  document.querySelectorAll('.bx-widget-wrapper, .bx-widget-container, .bx-widget').forEach((el) => {
    if (el.closest('#CartDrawer-BundleX')) return;
    el.style.setProperty('display', 'none', 'important');
  });
};

function finishBundlexCompleteAdd() {
  const button = document.getElementById('CartDrawer-BundleX-Add');
  window.__bundlexAddingComplete = false;
  window.selectBundlexSingleOffer();
  button?.removeAttribute('aria-disabled');
  button?.classList.remove('loading');
}

async function clearCartForBundle() {
  const cartUrl = window.routes?.cart_url || '/cart';
  const response = await fetch(`${cartUrl}/clear.js`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Unable to clear cart');
}

function submitCompleteBundle() {
  const form =
    document.querySelector('#MainContent product-form form[action*="/cart/add"]') ||
    document.querySelector('#MainContent form[action*="/cart/add"] [name="add"]')?.form;
  const submit =
    form?.querySelector('[name="add"]') ||
    form?.querySelector('.product-form__submit') ||
    form?.querySelector('button[type="submit"]');
  if (submit) {
    document
      .querySelector(
        '#MainContent [data-kaching-one-time], #MainContent .kaching-bundle__bar-one-time, #MainContent button[name="one-time"]'
      )
      ?.click();
    form.querySelectorAll('[name="selling_plan"]').forEach((input) => {
      input.value = '';
      input.disabled = true;
    });
    submit.click();
    form.querySelectorAll('[name="selling_plan"]').forEach((input) => {
      input.disabled = false;
    });
    return true;
  }
  const nativeAdd = document.querySelector(
    '#CartDrawer-BundleX .bx-atc, #CartDrawer-BundleX .bx-add-to-cart, #CartDrawer-BundleX button[name="add"]'
  );
  nativeAdd?.click();
  return !!nativeAdd;
}

window.addBundlexCompleteBundle = async function addBundlexCompleteBundle(event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  if (window.__bundlexAddingComplete) return;
  window.__bundlexAddingComplete = true;

  const button = document.getElementById('CartDrawer-BundleX-Add');
  const cart = document.querySelector('cart-drawer');
  button?.setAttribute('aria-disabled', 'true');
  button?.classList.add('loading');
  cart?.classList.add('cart-drawer--updating');
  window.selectBundlexCompleteOffer();

  try {
    await clearCartForBundle();
    window.selectBundlexCompleteOffer();
    if (!submitCompleteBundle()) throw new Error('Unable to add bundle');
    setTimeout(finishBundlexCompleteAdd, 2500);
  } catch (error) {
    console.error(error);
    cart?.classList.remove('cart-drawer--updating');
    finishBundlexCompleteAdd();
  }
};

document.addEventListener(
  'click',
  (event) => {
    if (event.target.closest('#CartDrawer-BundleX-Add')) {
      window.addBundlexCompleteBundle(event);
      return;
    }
    if (window.__bundlexAddingComplete) return;
    const mainAdd = event.target.closest(
      '#MainContent product-form [name="add"], #MainContent product-form .product-form__submit, #MainContent product-form button[type="submit"]'
    );
    if (mainAdd) window.selectBundlexSingleOffer();
  },
  true
);

document.addEventListener(
  'submit',
  (event) => {
    if (window.__bundlexAddingComplete) return;
    if (!event.target.closest('#MainContent product-form form[action*="/cart/add"]')) return;
    window.selectBundlexSingleOffer();
  },
  true
);

[400, 900, 1600, 2800, 4500].forEach((delay) => {
  setTimeout(() => window.restoreBundlexWidget(), delay);
});

document.addEventListener('DOMContentLoaded', () => {
  const parking = getBundlexParking();
  if (!parking || parking._bundlexObserver) return;
  const observer = new MutationObserver(() => window.restoreBundlexWidget());
  parking._bundlexObserver = observer;
  observer.observe(parking, { childList: true });
});
