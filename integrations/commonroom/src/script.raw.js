(function () {
    var GRANTED_COOKIE = '__gitbook_cookie_granted';

    if (document.cookie.split('; ').indexOf(GRANTED_COOKIE + '=yes') === -1) return;
    if (window.signals) return;

    // Calls made before the script has loaded wait in this array. The script also tracks
    // in-site navigation, so there is no page view to send from here.
    var signals = (window.signals = []);
    // Browsers reject cookies set on .gitbook.io, so keep them on the site's own hostname.
    if (window.location.hostname.endsWith('.gitbook.io')) signals._opts = { strictDomain: true };
    ['page', 'identify', 'form'].forEach(function (method) {
        signals[method] = function () {
            signals.push([method, arguments]);
            return signals;
        };
    });

    var s = document.createElement('script');
    s.src = 'https://cdn.cr-relay.com/v1/site/<SITE_ID>/signals.js';
    s.async = true;
    document.head.appendChild(s);
})();
