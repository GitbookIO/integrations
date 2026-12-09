import { ExposableError } from '@gitbook/runtime';

const DEFAULT_CUSTOM_AUTH_SERVER_ID = 'default';

export type OktaCustomAuthServerConfiguration = {
    id: string;
    authorization_endpoint: string;
    token_endpoint: string;
};

/**
 * Fetch the OAuth endpoints of an Okta custom authorization server from its discovery document.
 * An empty ID resolves to Okta's `default` authorization server.
 */
export async function fetchOktaCustomAuthServer(
    oktaDomain: string | undefined,
    customAuthServerId: string | undefined,
): Promise<OktaCustomAuthServerConfiguration> {
    if (!oktaDomain) {
        throw new ExposableError('Enter your Okta domain to include claims in the JWT token.');
    }

    const id = customAuthServerId?.trim() || DEFAULT_CUSTOM_AUTH_SERVER_ID;
    const discoveryURL = new URL(
        `oauth2/${encodeURIComponent(id)}/.well-known/openid-configuration`,
        `https://${oktaDomain}/`,
    );
    const response = await fetch(discoveryURL);

    if (!response.ok) {
        // Okta answers 401 (E0000015) for every ID when the organization has no API Access Management.
        if (response.status === 401 || response.status === 403) {
            throw new ExposableError(
                'Custom authorization servers are not available in your Okta organization: including claims requires Okta API Access Management. Turn off "Include claims in JWT token" to save without claims.',
            );
        }
        if (response.status === 400 || response.status === 404) {
            throw new ExposableError(
                `No custom authorization server with the ID "${id}" was found in your Okta organization. Check the ID in Okta under Security > API > Authorization Servers.`,
            );
        }
        throw new Error(`Okta discovery failed: HTTP ${response.status}`);
    }

    const { authorization_endpoint, token_endpoint } =
        await response.json<
            Pick<OktaCustomAuthServerConfiguration, 'authorization_endpoint' | 'token_endpoint'>
        >();

    return { id, authorization_endpoint, token_endpoint };
}
