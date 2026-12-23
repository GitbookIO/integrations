import type { OAuthConfig, OAuthResponse } from '@gitbook/runtime';
import { fetchUserInstallations } from './installations';
import type { GithubRuntimeContext } from './types';

type GithubOAuthResponse = Partial<OAuthResponse> & { error?: string };

export function getGithubOAuthConfiguration(
    context: GithubRuntimeContext,
): OAuthConfig<GithubOAuthResponse> {
    return {
        redirectURL: `${context.environment.integration.urls.publicEndpoint}/oauth`,
        clientId: context.environment.secrets.CLIENT_ID,
        clientSecret: context.environment.secrets.CLIENT_SECRET,
        authorizeURL: 'https://github.com/login/oauth/authorize',
        accessTokenURL: 'https://github.com/login/oauth/access_token',
        prompt: 'select_account',
        pkce: true,
        extractCredentials: async (response) => {
            // GitHub can return an OAuth error in an HTTP 200 response. Reject it before
            // createOAuthHandler replaces the installation's existing credentials.
            if (
                response?.error !== undefined ||
                typeof response?.access_token !== 'string' ||
                !response.access_token.trim()
            ) {
                throw new Error(
                    'GitHub authorization did not return an access token. Start authorization again.',
                );
            }

            // The user token only proves which installations the user can access. It isn't saved.
            const installations = await fetchUserInstallations(response.access_token);

            return {
                configuration: {
                    installations,
                    // With several accounts, the user picks the ones to share with GitBook.
                    ...(installations.length === 1
                        ? { selected_installations: [`${installations[0].id}`] }
                        : {}),
                    // Drop the token saved by the previous OAuth app.
                    oauth_credentials: undefined,
                },
            };
        },
    };
}
