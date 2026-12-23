import jwt from '@tsndr/cloudflare-worker-jwt';

import { IntegrationError } from '@gitbook/runtime';
import type { GithubInstallation, GithubRuntimeContext } from './types';

/**
 * Create a short-lived token that can only read the contents of a repository.
 * Returns `undefined` when the app isn't installed on the repository.
 */
export async function createFileAccessToken(
    context: GithubRuntimeContext,
    installations: GithubInstallation[],
    owner: string,
    repository: string,
): Promise<string | undefined> {
    const installation = installations.find(
        ({ account }) => account.toLowerCase() === owner.toLowerCase(),
    );
    if (!installation) {
        return undefined;
    }

    const response = await fetch(
        `https://api.github.com/app/installations/${installation.id}/access_tokens`,
        {
            method: 'POST',
            headers: {
                'User-Agent': 'request',
                Accept: 'application/vnd.github+json',
                Authorization: `Bearer ${await createAppToken(context)}`,
            },
            body: JSON.stringify({
                repositories: [repository],
                permissions: { contents: 'read' },
            }),
        },
    );
    if (!response.ok) {
        // The installation doesn't include the repository.
        if (response.status === 422) {
            return undefined;
        }
        // The app was uninstalled or suspended on GitHub.
        if (response.status === 403 || response.status === 404) {
            throw new IntegrationError('authentication_required');
        }
        throw new Error(`Failed to create a GitHub installation token: HTTP ${response.status}`);
    }

    const { token } = (await response.json()) as { token: string };
    return token;
}

/**
 * Create the token that authenticates as the GitHub App itself.
 */
async function createAppToken(context: GithubRuntimeContext): Promise<string> {
    const { CLIENT_ID, PRIVATE_KEY } = context.environment.secrets;
    const now = Math.floor(Date.now() / 1000);

    return jwt.sign(
        // Issued in the past to allow for clock drift. GitHub accepts at most 10 minutes.
        { iss: CLIENT_ID, iat: now - 60, exp: now + 5 * 60 },
        PRIVATE_KEY,
        { algorithm: 'RS256' },
    );
}
