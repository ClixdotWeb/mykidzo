// Meta Pixel & Conversions API Utility Library for MYKIDZO

// Storage keys
const UTM_STORAGE_KEY = 'mykidzo_meta_utm';

// Maps a standard event name to the admin toggle that controls it.
const EVENT_TOGGLE_MAP = {
  PageView: 'autoTrackPageView',
  ViewContent: 'autoTrackViewContent',
  AddToCart: 'autoTrackAddToCart',
  InitiateCheckout: 'autoTrackInitiateCheckout',
  Purchase: 'autoTrackPurchase',
  Lead: 'autoTrackLead',
  Search: 'autoTrackSearch'
};

const STANDARD_EVENTS = Object.keys(EVENT_TOGGLE_MAP).concat([
  'AddPaymentInfo',
  'CompleteRegistration'
]);

// Capture UTM & Ad click parameters from URL
export function captureAdParameters() {
  if (typeof window === 'undefined') return null;

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source');
    const utmMedium = urlParams.get('utm_medium');
    const utmCampaign = urlParams.get('utm_campaign');
    const utmContent = urlParams.get('utm_content') || urlParams.get('utm_ad');
    const utmTerm = urlParams.get('utm_term');
    const fbclid = urlParams.get('fbclid');

    // Only update if there are new tracking parameters
    if (utmSource || fbclid || utmCampaign) {
      const trackingData = {
        utm_source: utmSource || (fbclid ? 'meta_ads' : 'direct'),
        utm_medium: utmMedium || (fbclid ? 'paid_social' : ''),
        utm_campaign: utmCampaign || (fbclid ? 'meta_ad_traffic' : ''),
        utm_content: utmContent || '',
        utm_term: utmTerm || '',
        fbclid: fbclid || '',
        fbclidTime: fbclid ? Date.now() : 0,
        landingPage: window.location.pathname,
        referrer: document.referrer || '',
        timestamp: new Date().toISOString()
      };

      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(trackingData));
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(trackingData));
      return trackingData;
    }
  } catch (err) {
    console.warn('Could not capture ad tracking parameters:', err);
  }

  return getCapturedAdParameters();
}

// Retrieve saved UTM tracking data
export function getCapturedAdParameters() {
  if (typeof window === 'undefined') return {};

  try {
    const sessionData = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (sessionData) return JSON.parse(sessionData);

    const localData = localStorage.getItem(UTM_STORAGE_KEY);
    if (localData) return JSON.parse(localData);
  } catch (err) {
    console.warn('Error reading UTM storage:', err);
  }

  return {};
}

// Read a browser cookie by name (used for Meta's _fbp / _fbc match keys)
function readCookie(name) {
  if (typeof document === 'undefined') return '';
  try {
    const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[2]) : '';
  } catch (err) {
    return '';
  }
}

// Meta's browser match parameters: _fbp is set by the pixel, _fbc by an ad
// click. When the cookie is missing we rebuild fbc from the captured fbclid.
function getBrowserMatchKeys(adParams) {
  const fbp = readCookie('_fbp');
  let fbc = readCookie('_fbc');

  if (!fbc && adParams && adParams.fbclid) {
    const clickTime =
      Number(adParams.fbclidTime) || Date.parse(adParams.timestamp) || Date.now();
    fbc = `fb.1.${clickTime}.${adParams.fbclid}`;
  }

  return { fbp, fbc };
}

// A single id shared by the browser pixel and the server CAPI call so that
// Meta counts one event instead of two.
function createEventId(eventName) {
  const random = Math.random().toString(36).slice(2, 10);
  return `${eventName}.${Date.now()}.${random}`;
}

// ---------------------------------------------------------------------------
// Pixel bootstrap
// ---------------------------------------------------------------------------

let pixelReadyPromise = null;
let cachedConfig = null;

function injectPixelScript() {
  if (typeof window === 'undefined' || window.fbq) return;

  /* eslint-disable */
  (function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
}

// Loads the admin pixel settings once, injects and initialises fbq.
// Every tracking call awaits this, so no event can fire before init.
export function ensurePixelReady() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (pixelReadyPromise) return pixelReadyPromise;

  pixelReadyPromise = (async () => {
    try {
      const res = await fetch(`/api/meta-pixel/config?t=${Date.now()}`, {
        cache: 'no-store'
      });
      const body = await res.json();
      const config = body?.data || body || {};

      cachedConfig = config;

      const pixelId = (config.pixelId || '').trim();
      const isActive = config.isActive !== false;

      if (!pixelId || !isActive) return config;

      injectPixelScript();

      if (window.fbq && !window.__mykidzoPixelInitialised) {
        window.fbq('init', pixelId);
        window.__mykidzoPixelInitialised = pixelId;
      }

      return config;
    } catch (err) {
      console.warn('Meta Pixel initialization error:', err);
      return cachedConfig;
    }
  })();

  return pixelReadyPromise;
}

// Returns the cached pixel settings without triggering a fetch.
export function getPixelConfig() {
  return cachedConfig;
}

// True when the admin has this specific event switched on.
function isEventEnabled(config, eventName) {
  if (!config) return true; // settings unavailable: do not silently drop events
  if (config.isActive === false) return false;

  const toggle = EVENT_TOGGLE_MAP[eventName];
  if (!toggle) return true; // custom events are always allowed
  return config[toggle] !== false;
}

// Fire a standard or custom Meta Pixel event
export async function trackMetaPixelEvent(eventName, eventData = {}, customUserData = {}) {
  if (typeof window === 'undefined') return;

  const config = await ensurePixelReady();

  if (!isEventEnabled(config, eventName)) return;

  const adParams = getCapturedAdParameters();
  const eventId = createEventId(eventName);
  const payload = { currency: 'INR', ...eventData };

  // 1. Dispatch client-side to window.fbq
  if (window.fbq) {
    try {
      if (STANDARD_EVENTS.includes(eventName)) {
        window.fbq('track', eventName, payload, { eventID: eventId });
      } else {
        window.fbq('trackCustom', eventName, payload, { eventID: eventId });
      }
    } catch (err) {
      console.warn('Meta Pixel client track error:', err);
    }
  }

  // 2. Log event to MYKIDZO Backend for Dashboard Analytics & Server CAPI
  try {
    const { fbp, fbc } = getBrowserMatchKeys(adParams);

    const enrichedPayload = {
      eventName,
      eventId,
      eventData: payload,
      userData: {
        ...customUserData,
        fbp,
        fbc,
        userAgent: navigator.userAgent,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        url: window.location.href,
        path: window.location.pathname
      },
      adAttribution: adParams,
      timestamp: new Date().toISOString()
    };

    fetch('/api/meta-pixel/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enrichedPayload),
      keepalive: true
    }).catch(() => {});
  } catch (err) {
    // Non-blocking
  }
}
