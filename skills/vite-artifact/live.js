// Applies live patches from the artifact db, so a text or CSS change shows in seconds, before a rebuild.
// A patch is a doc in the `patches` collection: { page?: '' | 'docs/intro' | '*', selector?, text?, css? }.
// `page` is the route under the artifact's base, without slashes: '' is the home page, '*' every page.
// The artifact must declare db `patches` with read `view` and write `owner`.
(function () {
  var script = document.currentScript;
  var base = script ? new URL('.', script.src).pathname.replace(/\/$/, '') : '';
  var route = function () {
    var path = location.pathname;
    if (base && path.indexOf(base) === 0) path = path.slice(base.length);
    return path.replace(/(index)?\.html$/, '').replace(/^\/+|\/+$/g, '');
  };
  var patches = [];
  var style = document.createElement('style');
  style.id = 'live-patches';
  var apply = function () {
    if (!style.isConnected) document.head.appendChild(style);
    var current = route();
    var css = '';
    patches.forEach(function (patch) {
      if (patch.page !== undefined && patch.page !== '*' && patch.page !== current) return;
      if (typeof patch.css === 'string') css += patch.css + '\n';
      if (patch.selector && typeof patch.text === 'string') {
        document.querySelectorAll(patch.selector).forEach(function (element) {
          if (element.textContent !== patch.text) element.textContent = patch.text;
        });
      }
    });
    if (style.textContent !== css) style.textContent = css;
  };
  var start = async function () {
    // The artifact runtime installs `claude` after the page starts.
    for (var i = 0; i < 100 && !(self.claude && self.claude.use); i++) {
      await new Promise(function (resolve) { setTimeout(resolve, 100); });
    }
    if (!(self.claude && self.claude.use)) return;
    var db = await self.claude.use('db');
    if (!db) return;
    db.collection('patches').onSnapshot(function (snapshot) {
      patches = snapshot.docs.map(function (doc) { return doc.data(); });
      apply();
    }, function (error) { console.warn('live patches', error); });
    // A client-side render can replace patched nodes, so patches are applied again after each change.
    var timer;
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(apply, 30); })
      .observe(document.documentElement, { childList: true, subtree: true });
    addEventListener('popstate', function () { setTimeout(apply, 30); });
  };
  start();
})();
