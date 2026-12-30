(function () {
    var w = window;
    var d = document;

    var SCRIPT_URL = 'https://cdn-cookieyes.com/client_data/<COOKIEYES_ID>/script.js';
    var CONSENT_STORAGE_KEY = 'cookieyes-gitbook-last-consent-decision';
    var LOG_PREFIX = '[GitBook CookieYes integration]';
    // CookieYes records the choice asynchronously. Reloading at once would lose that record.
    var CONSENT_LOG_DELAY_MS = 1500;

    function injectCookieYes() {
        if (d.getElementById('cookieyes')) return;

        var s = d.createElement('script');
        s.id = 'cookieyes';
        s.src = SCRIPT_URL;
        s.onerror = function () {
            console.error(LOG_PREFIX, 'Failed to load ' + SCRIPT_URL + '.');
        };
        d.head.appendChild(s);
    }

    w.addEventListener('load', function () {
        if (!w.GitBook || typeof w.GitBook.registerCookieBanner !== 'function') return;

        w.GitBook.registerCookieBanner(function ({ onApprove, onReject }) {
            function forwardDecision() {
                var approve = false;
                var hasChosen = false;
                try {
                    var consent = w.getCkyConsent();
                    var optional = Object.keys(consent.categories).filter(function (category) {
                        return category !== 'necessary';
                    });
                    // GitBook has one switch for every tracker, so a partial choice must keep it off.
                    approve =
                        optional.length > 0 &&
                        optional.every(function (category) {
                            return consent.categories[category];
                        });
                    hasChosen = consent.isUserActionCompleted;
                } catch (e) {
                    console.error(LOG_PREFIX, 'Failed to read the CookieYes consent state.', e);
                }

                // A visitor broadcasting Global Privacy Control must not be tracked.
                if (w.GitBook.isGlobalPrivacyControlEnabled()) approve = false;

                var isDisabled = w.GitBook.isCookiesTrackingDisabled();
                // onApprove/onReject reload the page, so skip decisions GitBook already holds.
                if (isDisabled === !approve) {
                    // Forget the decision we sent, or a later change of mind could be skipped.
                    try {
                        w.sessionStorage.removeItem(CONSENT_STORAGE_KEY);
                    } catch (e) {}
                    return;
                }

                if (isDisabled === undefined && !approve && !hasChosen) return;

                try {
                    // CookieYes deletes the cookies it lists under a refused category. If GitBook's
                    // consent cookie is one of them, sending the refusal again would reload forever.
                    var decision = approve ? 'approve' : 'reject';
                    if (w.sessionStorage.getItem(CONSENT_STORAGE_KEY) === decision) return;
                    w.sessionStorage.setItem(CONSENT_STORAGE_KEY, decision);
                } catch (e) {
                    return;
                }

                if (approve) {
                    onApprove();
                } else {
                    onReject();
                }
            }

            d.addEventListener('cookieyes_banner_load', forwardDecision);
            // Also fires with the default consent before the visitor has chosen anything.
            d.addEventListener('cookieyes_consent_update', function () {
                setTimeout(forwardDecision, CONSENT_LOG_DELAY_MS);
            });

            injectCookieYes();
        });
    });
})();
