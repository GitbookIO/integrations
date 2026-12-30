(function (win, doc, script, layer) {
    const id = '<TO_REPLACE>';
    const GRANTED_COOKIE = '__gitbook_cookie_granted';

    function triggerView(win) {
        win.gtag('event', 'page_view', {
            page_path: win.location.pathname,
            page_location: win.location.href,
            page_title: win.document.title,
            send_to: 'tracking_views',
        });
    }

    function getCookie(cname) {
        const name = `${cname}=`;
        const decodedCookie = decodeURIComponent(document.cookie);
        const ca = decodedCookie.split(';');
        for (let i = 0; i < ca.length; i++) {
            let c = ca[i];
            while (c.charAt(0) === ' ') {
                c = c.substring(1);
            }
            if (c.indexOf(name) === 0) {
                return c.substring(name.length, c.length);
            }
        }
        return '';
    }

    const disableCookies = getCookie(GRANTED_COOKIE) !== 'yes';

    win[layer] = win[layer] || [];
    win.gtag = function () {
        win[layer].push(arguments);
    };

    // Consent must be configured before gtag is loaded, else it will be ignored
    const consent = disableCookies ? 'denied' : 'granted';
    win.gtag('consent', 'default', {
        ad_storage: consent,
        analytics_storage: consent,
        ad_user_data: consent,
        ad_personalization: consent,
    });
    const f = doc.getElementsByTagName(script)[0],
        j = doc.createElement(script),
        dl = layer !== 'dataLayer' ? `&l=${layer}` : '';
    j.async = true;
    j.src = `https://www.googletagmanager.com/gtag/js?id=${id}${dl}`;
    j.onload = function () {
        win.gtag('js', new Date());
        win.gtag('config', id, {
            send_page_view: false,
            anonymize_ip: true,
            groups: 'tracking_views',
            ...(disableCookies ? { client_storage: 'none' } : {}),
        });

        // Prevent pageview when consent is not granted. Necessary because the page_view
        // event will set the _ga_<container-id> cookie, even with storage disabled
        if (!disableCookies) {
            triggerView(win);

            let pendingView;
            win.history.pushState = new Proxy(win.history.pushState, {
                apply: (target, thisArg, argArray) => {
                    const result = target.apply(thisArg, argArray);
                    // Drop the view of a page left before it had a title, or it would get this page's title.
                    clearTimeout(pendingView);
                    // The title changes after the URL, and stays empty until the page metadata arrives.
                    const sendWhenTitled = (retries) => {
                        if (win.document.title || retries === 0) {
                            triggerView(win);
                        } else {
                            pendingView = setTimeout(sendWhenTitled, 50, retries - 1);
                        }
                    };
                    pendingView = setTimeout(sendWhenTitled, 0, 40);
                    return result;
                },
            });
        }
    };
    f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer');
