/*!
 * Canary — hide the header "Self-Check" pill after a visitor clicks it.
 * Staged for approval (Reese · Canary Brand & Web, 2026-12-24). Not deployed.
 *
 * Load BLOCKING in <head>, before first paint:
 *   <script src="/assets/self-check-nav.js?v=1"></script>
 * External file on purpose: /self-check/ ships a CSP of "script-src 'self'",
 * which blocks inline <script>. Same-origin files are allowed.
 *
 * Storage key: localStorage "canary_self_check_clicked" = "1"
 * Effect:      <html class="self-check-visited">  +  CSS hides .head a.sc-link
 */
(function () {
  'use strict';
  var KEY = 'canary_self_check_clicked';
  var root = document.documentElement;

  function hasClicked() {
    try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function remember() {
    try { window.localStorage.setItem(KEY, '1'); } catch (e) { /* private mode / storage blocked */ }
  }
  function hide() { root.classList.add('self-check-visited'); }
  function show() { root.classList.remove('self-check-visited'); }

  // 1) Before first paint on every page load (returning visitors see no flash).
  if (hasClicked()) hide();

  function isHeaderSelfCheck(el) {
    if (!el || !el.closest) return null;
    var a = el.closest('a.sc-link, a[data-nav-self-check]');
    return a && a.closest('.head, header') ? a : null;
  }

  // 2) Click (and keyboard Enter) on the header pill: remember + hide right away.
  //    Navigation still proceeds normally.
  document.addEventListener('click', function (ev) {
    if (isHeaderSelfCheck(ev.target)) { remember(); hide(); }
  }, true);

  // 3) Middle-click / open in new tab.
  document.addEventListener('auxclick', function (ev) {
    if (ev.button === 1 && isHeaderSelfCheck(ev.target)) { remember(); hide(); }
  }, true);

  // 4) Keep other open tabs in sync.
  window.addEventListener('storage', function (ev) {
    if (ev.key === KEY || ev.key === null) { if (hasClicked()) hide(); else show(); }
  });

  // 5) Back/forward cache restore: re-check storage.
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) { if (hasClicked()) hide(); }
  });

  // 6) Ship the hide rule with the script too, so it also applies on pages whose
  //    stylesheet does not load (live 404.html points at /canary-site/assets/style.css, which 404s).
  //    style-src allows this: no CSP on most pages; /self-check/ allows 'unsafe-inline' styles.
  try {
    var st = document.createElement('style');
    st.setAttribute('data-self-check-nav', '');
    st.textContent = '.self-check-visited .head a.sc-link,.self-check-visited .head a[data-nav-self-check],.self-check-visited header a.sc-link{display:none !important}';
    (document.head || root).appendChild(st);
  } catch (e) { /* fall back to the rule in style.css */ }
})();
