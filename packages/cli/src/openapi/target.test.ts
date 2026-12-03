import { describe, expect, it, mock } from 'bun:test';
import prompts from 'prompts';

const listOrganizationsForAuthenticatedUser = mock(async () => ({
    data: { items: [{ id: 'org_1', title: 'Demo' }] },
}));
const listSites = mock(async () => ({
    data: { items: [{ id: 'site_1', title: 'Petstore' }] },
}));
const listOpenApiSpecs = mock(async () => ({
    data: { items: [{ slug: 'my-api' }] },
}));

mock.module('../remote', () => ({
    getAPIClient: async () => ({
        orgs: {
            listOrganizationsForAuthenticatedUser,
            listSites,
            listOpenApiSpecs,
        },
    }),
}));

process.stdin.isTTY = true;
const { resolvePublishTarget } = await import('./target');

describe('resolvePublishTarget', () => {
    it('asks nothing when every option is given', async () => {
        const target = await resolvePublishTarget({
            options: {
                organization: 'org_1',
                spec: 'my-api',
                preview: true,
                site: 'site_1',
            },
            canPreview: true,
        });

        expect(target).toEqual({
            organization: 'org_1',
            spec: 'my-api',
            preview: true,
            site: 'site_1',
        });
        expect(listOrganizationsForAuthenticatedUser).not.toHaveBeenCalled();
    });

    it('publishes live for the site when --site comes without --preview', async () => {
        const target = await resolvePublishTarget({
            options: { organization: 'org_1', spec: 'my-api', site: 'site_1' },
            canPreview: true,
        });

        expect(target).toEqual({
            organization: 'org_1',
            spec: 'my-api',
            preview: false,
            site: 'site_1',
        });
    });

    it('asks for the organization, where to publish, the site and the specification', async () => {
        prompts.inject(['org_1', true, 'site_1', 'my-api']);

        const target = await resolvePublishTarget({
            options: {},
            canPreview: true,
        });

        expect(target).toEqual({
            organization: 'org_1',
            spec: 'my-api',
            preview: true,
            site: 'site_1',
        });
        expect(listSites).toHaveBeenCalledWith('org_1', { limit: 1000 });
    });
});
