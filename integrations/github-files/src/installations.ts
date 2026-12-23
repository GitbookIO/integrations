import type { GithubInstallation, GithubInstallationConfiguration } from './types';

const PER_PAGE = 100;

/**
 * List the installations of the app that the GitHub user can access.
 */
export async function fetchUserInstallations(userToken: string): Promise<GithubInstallation[]> {
    const installations: GithubInstallation[] = [];

    for (let page = 1; ; page++) {
        const response = await fetch(
            `https://api.github.com/user/installations?per_page=${PER_PAGE}&page=${page}`,
            {
                headers: {
                    'User-Agent': 'request',
                    Accept: 'application/vnd.github+json',
                    Authorization: `Bearer ${userToken}`,
                },
            },
        );
        if (!response.ok) {
            throw new Error(`Failed to list GitHub installations: HTTP ${response.status}`);
        }

        const body = (await response.json()) as {
            installations: { id: number; account: { login: string } }[];
        };
        installations.push(
            ...body.installations.map(({ id, account }) => ({ id, account: account.login })),
        );

        if (body.installations.length < PER_PAGE) {
            return installations;
        }
    }
}

/**
 * Get the installations files can be read from. Only installations verified when connecting count,
 * so a selection that is no longer accessible after reconnecting is ignored.
 */
export function getSelectedInstallations(
    configuration: GithubInstallationConfiguration,
): GithubInstallation[] {
    const selected = configuration.selected_installations ?? [];
    return (configuration.installations ?? []).filter(({ id }) => selected.includes(`${id}`));
}
