import {
    createIntegration,
    FetchPublishScriptEventCallback,
    RuntimeContext,
    RuntimeEnvironment,
} from '@gitbook/runtime';

import script from './script.raw.js';

type CookieYesRuntimeContext = RuntimeContext<
    RuntimeEnvironment<
        {},
        {
            cookieyes_id?: string;
        }
    >
>;

// The ID ends up in a script URL, so nothing else than an ID can go through.
const ID_RE = /^[A-Za-z0-9_-]+$/;

export const handleFetchEvent: FetchPublishScriptEventCallback = async (
    event,
    { environment }: CookieYesRuntimeContext,
) => {
    const cookieYesId = environment.siteInstallation?.configuration?.cookieyes_id?.trim();

    if (!cookieYesId || !ID_RE.test(cookieYesId)) {
        return;
    }

    return new Response((script as string).replace('<COOKIEYES_ID>', cookieYesId), {
        headers: {
            'Content-Type': 'application/javascript',
            'Cache-Control': 'max-age=604800',
        },
    });
};

export default createIntegration<CookieYesRuntimeContext>({
    fetch_published_script: handleFetchEvent,
});
