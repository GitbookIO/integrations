import {
    createIntegration,
    FetchPublishScriptEventCallback,
    RuntimeContext,
    RuntimeEnvironment,
} from '@gitbook/runtime';

import script from './script.raw.js';

type MineOSRuntimeContext = RuntimeContext<
    RuntimeEnvironment<
        {},
        {
            config_id?: string;
        }
    >
>;

const CONFIG_ID_RE = /^(?:https:\/\/cmp\.mineos\.ai\/)?([A-Za-z0-9_-]+)(?:\/configuration\.js)?$/;

// Accepts the ID or the full URL, and keeps one safe path segment so the URL stays on the MineOS CDN.
export function resolveConfigUrl(value: string): string | undefined {
    const id = value.trim().match(CONFIG_ID_RE)?.[1];
    return id ? `https://cmp.mineos.ai/${id}/configuration.js` : undefined;
}

export const handleFetchEvent: FetchPublishScriptEventCallback = async (
    event,
    { environment }: MineOSRuntimeContext,
) => {
    const configId = environment.siteInstallation?.configuration?.config_id;
    const configUrl = configId ? resolveConfigUrl(configId) : undefined;

    if (!configUrl) {
        return;
    }

    return new Response((script as string).replace('<CONFIG_URL>', configUrl), {
        headers: {
            'Content-Type': 'application/javascript',
            'Cache-Control': 'max-age=604800',
        },
    });
};

export default createIntegration<MineOSRuntimeContext>({
    fetch_published_script: handleFetchEvent,
});
