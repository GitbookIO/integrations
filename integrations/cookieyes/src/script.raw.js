(function () {
    var w = window;
    var d = document;

    var SCRIPT_URL = 'https://cdn-cookieyes.com/client_data/<COOKIEYES_ID>/script.js';
    var REFUSAL_SENT_KEY = '__gitbook_cookieyes_refusal_sent';
    var LOG_PREFIX = '[GitBook CookieYes integration]';
    // CookieYes records the choice asynchronously. Reloading at once would lose that record.
    var CONSENT_LOG_DELAY_MS = 500;

    function isRefusalSent() {
        try {
            return w.sessionStorage.getItem(REFUSAL_SENT_KEY) === 'yes';
        } catch (e) {
            return false;
        }
    }

    function setRefusalSent(sent) {
        try {
            if (sent) {
                w.sessionStorage.setItem(REFUSAL_SENT_KEY, 'yes');
            } else {
                w.sessionStorage.removeItem(REFUSAL_SENT_KEY);
            }
        } catch (e) {}
    }

    w.addEventListener('load', function () {
        if (!w.GitBook || typeof w.GitBook.registerCookieBanner !== 'function') return;

        w.GitBook.registerCookieBanner(function ({ onApprove, onReject }) {
            function forwardDecision() {
                var approve = false;
                var hasChosen = true;
                try {
                    var consent = w.getCkyConsent();
                    var categories = Object.values(consent.categories);
                    // GitBook has one switch for every tracker, so a partial choice must keep it off.
                    approve = categories.length > 0 && categories.every(Boolean);
                    hasChosen = consent.isUserActionCompleted;
                } catch (e) {
                    console.error(LOG_PREFIX, 'Failed to read the CookieYes consent state.', e);
                }

                // A visitor broadcasting Global Privacy Control must not be tracked.
                if (w.GitBook.isGlobalPrivacyControlEnabled()) approve = false;

                var isDisabled = w.GitBook.isCookiesTrackingDisabled();
                // onApprove/onReject reload the page, so skip decisions GitBook already holds.
                if (isDisabled === !approve) return;

                if (approve) {
                    setRefusalSent(false);
                    onApprove();
                    return;
                }

                if (isDisabled === undefined) {
                    if (!hasChosen) return;
                    // CookieYes deletes the cookies it lists under a refused category. If GitBook's
                    // consent cookie is one of them, sending the refusal again would reload forever.
                    if (isRefusalSent()) return;
                    setRefusalSent(true);
                }
                onReject();
            }

            d.addEventListener('cookieyes_banner_load', forwardDecision);
            // Also fires with the default consent before the visitor has chosen anything.
            d.addEventListener('cookieyes_consent_update', function () {
                setTimeout(forwardDecision, CONSENT_LOG_DELAY_MS);
            });

            var s = d.createElement('script');
            s.id = 'cookieyes';
            s.src = SCRIPT_URL;
            s.onerror = function () {
                console.error(LOG_PREFIX, 'Failed to load ' + SCRIPT_URL + '.');
            };
            d.head.appendChild(s);
        });
    });
})();
