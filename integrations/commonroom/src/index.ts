import {
    createIntegration,
    FetchPublishScriptEventCallback,
    RuntimeContext,
    RuntimeEnvironment,
} from '@gitbook/runtime';

import script from './script.raw.js';

type CommonRoomRuntimeContext = RuntimeContext<
    RuntimeEnvironment<
        {},
        {
            site_id?: string;
        }
    >
>;

// The ID ends up in a script URL, so nothing else than an ID can go through.
const ID_RE = /^[A-Za-z0-9_-]+$/;

export const handleFetchEvent: FetchPublishScriptEventCallback = async (
    event,
    { environment }: CommonRoomRuntimeContext,
) => {
    const siteId = environment.siteInstallation?.configuration?.site_id?.trim();

    if (!siteId || !ID_RE.test(siteId)) {
        return;
    }

    return new Response((script as string).replace('<SITE_ID>', siteId), {
        headers: {
            'Content-Type': 'application/javascript',
            'Cache-Control': 'max-age=604800',
        },
    });
};

export default createIntegration<CommonRoomRuntimeContext>({
    fetch_published_script: handleFetchEvent,
});
