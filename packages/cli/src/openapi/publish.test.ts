import { describe, expect, it, mock, spyOn } from 'bun:test';

const versionResponses = [
    {
        status: 202,
        headers: new Headers({ 'Retry-After': '0.01' }),
        data: { message: 'processing' },
    },
    { status: 201, headers: new Headers(), data: { id: 'ver_1' } },
];
const createOpenApiSpecVersion = mock(async () => versionResponses.shift());
const createSiteRevision = mock(async () => ({ data: { urls: { preview: 'p', app: 'a' } } }));

mock.module('../remote', () => ({
    getAPIClient: async () => ({ orgs: { createOpenApiSpecVersion, createSiteRevision } }),
}));

const { previewOpenAPISpecificationFromFilepath } = await import('./publish');

describe('previewOpenAPISpecificationFromFilepath', () => {
    it('sends the upload again while it is processing, then creates the site revision', async () => {
        spyOn(console, 'error').mockImplementation(() => {});

        await previewOpenAPISpecificationFromFilepath({
            specSlug: 'my-api',
            organizationId: 'org_1',
            siteId: 'site_1',
            filepath: import.meta.path,
        });

        expect(createOpenApiSpecVersion).toHaveBeenCalledTimes(2);
        expect(createSiteRevision).toHaveBeenCalledWith('org_1', 'site_1', {
            openapi: { 'my-api': 'ver_1' },
        });
    });
});
