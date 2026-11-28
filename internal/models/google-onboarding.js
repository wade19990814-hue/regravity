// A new profile was requested from Regravity. Start the same personal sign-in
// the Hub exposes on its welcome screen, once, in that local window only.
(() => {
  const expected = '--regravity-google-onboarding=' + location.origin;
  if (window.top !== window || !process.argv.includes(expected)) return;
  const labels = ['Continue with Google', __GOOGLE_SIGN_IN_LABEL__];
  function ready() {
    const key = 'regravity-google-onboarding';
    if (sessionStorage.getItem(key)) return;
    const observer = new MutationObserver(start);
    const timer = setTimeout(() => observer.disconnect(), 60000);
    function start() {
      const button = Array.from(document.querySelectorAll('.entrance-auth-panel button[title]'))
        .find(node => labels.includes(node.title) && !node.disabled && node.getClientRects().length);
      if (!button) return;
      observer.disconnect();
      clearTimeout(timer);
      sessionStorage.setItem(key, 'started');
      button.click();
    }
    observer.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['title','disabled']});
    start();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready, {once: true});
  else ready();
})();
