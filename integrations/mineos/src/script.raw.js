(function () {
    var w = window;
    var d = document;

    var CONFIG_URL = '<CONFIG_URL>';
    var CMP_URL = 'https://cmp.mineos.ai/cmp.js';
    var SETTINGS_HASH = '#mineos-cookie-settings';
    var LOG_PREFIX = '[GitBook MineOS integration]';
    // These are always granted, so they say nothing about the visitor's choice.
    var ALWAYS_ON_CATEGORIES = ['necessary', 'essential', 'unclassified'];

    function logError() {
        try {
            var args = Array.prototype.slice.call(arguments);
            args.unshift(LOG_PREFIX);
            console.error.apply(console, args);
        } catch (e) {}
    }

    function loadScript({ src, attributes, onLoad }) {
        var s = d.createElement('script');
        s.src = src;
        for (var name in attributes || {}) {
            s.setAttribute(name, attributes[name]);
        }
        s.onload = onLoad;
        s.onerror = function () {
            logError('Failed to load ' + src + '.');
        };
        d.head.appendChild(s);
    }

    // cmp.js reads the configuration set by configuration.js, so it must run second.
    function injectMineOS(onLoad) {
        loadScript({
            src: CONFIG_URL,
            onLoad: function () {
                // GitBook loads integrations after the page, too late for MineOS to block scripts as
                // they load. GitBook's own tracking scripts already wait for the decision we forward.
                loadScript({
                    src: CMP_URL,
                    attributes: { 'data-auto-blocking': 'disabled' },
                    onLoad: onLoad,
                });
            },
        });
    }

    function hasNonEssentialConsent(consent) {
        if (!consent || typeof consent !== 'object') return false;
        return Object.keys(consent).some(function (category) {
            return (
                consent[category] === true &&
                ALWAYS_ON_CATEGORIES.indexOf(category.toLowerCase()) === -1
            );
        });
    }

    function l() {
        if (!w.GitBook || typeof w.GitBook.registerCookieBanner !== 'function') return;

        w.GitBook.registerCookieBanner(function ({ onApprove, onReject }) {
            function forwardDecision() {
                var approve;
                try {
                    var consent = w.MineCMP.getConsent();
                    // No choice yet: MineOS shows its banner and calls back once the visitor answers.
                    if (!consent) return;
                    approve = hasNonEssentialConsent(consent);
                } catch (e) {
                    logError('Failed to read the MineOS consent state.', e);
                    approve = false;
                }

                // A visitor broadcasting Global Privacy Control must not be tracked.
                if (approve && w.GitBook.isGlobalPrivacyControlEnabled()) approve = false;

                // onApprove/onReject reload the page, so skip decisions GitBook already holds.
                if (w.GitBook.isCookiesTrackingDisabled() === !approve) return;

                if (approve) {
                    onApprove();
                } else {
                    onReject();
                }
            }

            injectMineOS(function () {
                if (!w.MineCMP) {
                    logError('MineOS loaded but window.MineCMP is missing.');
                    return;
                }
                w.MineCMP.onReady(forwardDecision);
                w.MineCMP.onConsentChange(forwardDecision);
            });

            // Footer links can't use javascript: URLs, so a link ending with this hash opens the preferences.
            d.addEventListener(
                'click',
                function (event) {
                    var link = event.target instanceof Element && event.target.closest('a[href]');
                    if (!link || link.hash !== SETTINGS_HASH || !w.MineCMP) return;
                    event.preventDefault();
                    w.MineCMP.show('second');
                },
                true,
            );
        });
    }

    if (w.attachEvent) {
        w.attachEvent('onload', l);
    } else {
        w.addEventListener('load', l, false);
    }
})();
