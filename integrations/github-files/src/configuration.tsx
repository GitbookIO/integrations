import { ContentKitIcon } from '@gitbook/api';
import { createComponent } from '@gitbook/runtime';

import { getSelectedInstallations } from './installations';
import type { GithubRuntimeContext } from './types';

/**
 * Install the GitHub App, connect it and select the GitHub accounts to read files from.
 */
export const configurationComponent = createComponent<
    {},
    { installations: string[] },
    { action: 'select.installations'; installations: string[] },
    GithubRuntimeContext
>({
    componentId: 'configure',
    initialState: (_props, _renderContext, context) => ({
        installations: getSelectedInstallations(
            context.environment.installation?.configuration ?? {},
        ).map(({ id }) => `${id}`),
    }),
    action: async (element, action, context) => {
        switch (action.action) {
            case 'select.installations': {
                const installation = context.environment.installation!;
                const selected = getSelectedInstallations({
                    installations: installation.configuration.installations,
                    selected_installations: action.installations,
                }).map(({ id }) => `${id}`);

                await context.api.integrations.updateIntegrationInstallation(
                    context.environment.integration.name,
                    installation.id,
                    {
                        configuration: {
                            ...installation.configuration,
                            selected_installations: selected,
                        },
                    },
                );

                return { ...element, state: { installations: selected } };
            }
        }

        return element;
    },
    render: async (element, context) => {
        element.setCache({ maxAge: 0 });

        const { installation, secrets } = context.environment;
        const installations = installation?.configuration.installations;
        const installURL = `${secrets.APP_INSTALL_URL}/installations/new`;

        return (
            <block>
                <vstack>
                    <input
                        label="Install on GitHub"
                        hint="Choose the repositories GitBook can read. An organization owner may need to approve the installation."
                        element={
                            <button
                                label="Install or manage"
                                icon={ContentKitIcon.Github}
                                onPress={{ action: '@ui.url.open', url: installURL }}
                            />
                        }
                    />
                    <input
                        label="Connect"
                        hint={
                            installations?.length === 0
                                ? 'The app is not installed on any GitHub account you can access. Install it, or wait for an organization owner to approve it, then connect again.'
                                : 'Connect once the app is installed. Reconnect to add more GitHub accounts.'
                        }
                        element={
                            <button
                                label={installations?.length ? 'Reconnect' : 'Connect with GitHub'}
                                icon={ContentKitIcon.Github}
                                onPress={{
                                    action: '@ui.url.open',
                                    url: `${installation?.urls.publicEndpoint}/oauth`,
                                }}
                            />
                        }
                    />
                    {installations?.length ? (
                        <input
                            label="GitHub accounts"
                            hint="Select the accounts to show files from."
                            element={
                                <select
                                    state="installations"
                                    onValueChange={{
                                        action: 'select.installations',
                                        installations: element.dynamicState('installations'),
                                    }}
                                    multiple
                                    options={installations.map(({ id, account }) => ({
                                        id: `${id}`,
                                        label: account,
                                    }))}
                                />
                            }
                        />
                    ) : null}
                </vstack>
            </block>
        );
    },
});
