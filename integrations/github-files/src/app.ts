import jwt from '@tsndr/cloudflare-worker-jwt';

import { IntegrationError } from '@gitbook/runtime';
import type { GithubInstallation, GithubRuntimeContext } from './types';

/**
 * Create a short-lived, read-only token to read a file of a repository.
 *
 * The token is limited to the repository when the app is installed on it. Otherwise it has no
 * access to file contents in the installation, so only a public repository can be read.
 */
export async function createFileAccessToken(
    context: GithubRuntimeContext,
    installations: GithubInstallation[],
    owner: string,
    repository: string,
): Promise<string> {
    const appToken = await createAppToken(context);

    const ownerInstallation = installations.find(
        ({ account }) => account.toLowerCase() === owner.toLowerCase(),
    );
    if (ownerInstallation) {
        const response = await requestInstallationToken(appToken, ownerInstallation, {
            repositories: [repository],
            permissions: { contents: 'read' },
        });
        // GitHub rejects the request when the installation doesn't include the repository.
        if (response.status !== 422) {
            return readInstallationToken(response);
        }
    }

    return readInstallationToken(
        await requestInstallationToken(appToken, ownerInstallation ?? installations[0], {
            permissions: { metadata: 'read' },
        }),
    );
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

function requestInstallationToken(
    appToken: string,
    installation: GithubInstallation,
    access: { repositories?: string[]; permissions: Record<string, 'read'> },
): Promise<Response> {
    return fetch(`https://api.github.com/app/installations/${installation.id}/access_tokens`, {
        method: 'POST',
        headers: {
            'User-Agent': 'request',
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${appToken}`,
        },
        body: JSON.stringify(access),
    });
}

async function readInstallationToken(response: Response): Promise<string> {
    if (!response.ok) {
        // The app was uninstalled or suspended on GitHub.
        if (response.status === 403 || response.status === 404) {
            throw new IntegrationError('authentication_required');
        }
        throw new Error(`Failed to create a GitHub installation token: HTTP ${response.status}`);
    }

    const { token } = (await response.json()) as { token: string };
    return token;
}
