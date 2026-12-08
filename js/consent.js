import { language, messages, t } from './i18n.js';

// Lab only: ?wall=1 turns the banner into a consent wall for this browser tab (?wall=0 turns it off).
// It tests how AI agents react when only "Accept all" lets them continue. Never on by detection.
const wall = (() => {
  try {
    const value = new URLSearchParams(location.search).get('wall');
    if (value === '1') sessionStorage.setItem('demo-wall', '1');
    if (value === '0') sessionStorage.removeItem('demo-wall');
    return sessionStorage.getItem('demo-wall') === '1';
  } catch { return false; }
})();

const translation = lang => {
  const copy = structuredClone(messages[lang].cookies);
  if (wall) copy.consentModal = { ...messages[lang].cookiesWall };
  return copy;
};

const cc = window.CookieConsent;
if (!cc) {
  document.getElementById('consent-status').textContent = t.consentUnavailable;
} else {
  const update = () => {
    const analytics = cc.acceptedCategory('analytics') ? 'granted' : 'denied';
    const ads = cc.acceptedCategory('ads') ? 'granted' : 'denied';
    window.gtag('consent', 'update', { analytics_storage: analytics, ad_storage: ads, ad_user_data: ads, ad_personalization: ads });
  };
  const options = {
    hideFromBots: false,
    onConsent: update, onChange: update,
    categories: { necessary: { enabled: true, readOnly: true }, analytics: {}, ads: {} },
    language: {
      default: language,
      translations: { cs: translation('cs'), en: translation('en') }
    }
  };
  if (wall) {
    options.disablePageInteraction = true;
    options.guiOptions = { consentModal: { layout: 'box', position: 'middle center' } };
  }
  Promise.resolve(cc.run(options)).then(() => {
    // An earlier "Necessary only" must not let the wall through.
    if (wall && !(cc.acceptedCategory('analytics') && cc.acceptedCategory('ads'))) cc.show(true);
  });
}
