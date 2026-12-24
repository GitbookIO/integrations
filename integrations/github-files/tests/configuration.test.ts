import { expect, it, mock } from 'bun:test';

import { configurationComponent } from '../src/configuration';
import type { GithubRuntimeContext } from '../src/types';

it('only selects installations verified when connecting', async () => {
    const updateIntegrationInstallation = mock(async () => ({ data: {} }));
    const installations = [
        { id: 1, account: 'first' },
        { id: 2, account: 'second' },
    ];
    const context = {
        environment: {
            integration: { name: 'github-files' },
            installation: {
                id: 'installation',
                configuration: { installations },
                urls: { publicEndpoint: 'https://example.com/installation' },
            },
            secrets: { APP_INSTALL_URL: 'https://github.com/apps/test' },
        },
        api: { integrations: { updateIntegrationInstallation } },
    } as unknown as GithubRuntimeContext;

    const response = await configurationComponent.render(
        {
            type: 'ui_render',
            componentId: 'configure',
            props: {},
            context: {},
            action: { action: 'select.installations', installations: ['2', '999'] },
        } as unknown as Parameters<typeof configurationComponent.render>[0],
        context,
    );

    expect((response as Response).status).toBe(200);
    expect(updateIntegrationInstallation).toHaveBeenCalledWith('github-files', 'installation', {
        configuration: { installations, selected_installations: ['2'] },
    });
});
