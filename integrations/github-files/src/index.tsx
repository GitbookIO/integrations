import { ContentKitIcon } from '@gitbook/api';
import { createIntegration, createComponent } from '@gitbook/runtime';

import { getGithubContent, GithubProps } from './github';
import { getFileExtension } from './utils';

const embedBlock = createComponent<
    { url?: string; visible?: boolean },
    { visible: boolean },
    {
        action: 'show' | 'hide';
    }
>({
    componentId: 'github-code-block',
    initialState: (props) => {
        return {
            visible: props.visible ?? true,
        };
    },
    async action(element, action) {
        switch (action.action) {
            case '@link.unfurl': {
                const { url } = action;

                return {
                    props: {
                        url,
                    },
                };
            }
            case 'show': {
                return {
                    ...element,
                    state: { visible: true },
                    props: {
                        ...element.props,
                        visible: true,
                    },
                };
            }
            case 'hide': {
                return {
                    ...element,
                    state: { visible: false },
                    props: { ...element.props, visible: false },
                };
            }
        }

        return element;
    },

    async render(element, context) {
        const { url } = element.props as GithubProps;
        const found = await getGithubContent(url, context);

        if (!found) {
            return (
                <block>
                    <card
                        title={'Not found'}
                        onPress={{
                            action: '@ui.url.open',
                            url,
                        }}
                        icon={
                            context.environment.integration.urls.icon ? (
                                <image
                                    source={{
                                        url: context.environment.integration.urls.icon,
                                    }}
                                    aspectRatio={1}
                                />
                            ) : undefined
                        }
                    />
                </block>
            );
        }

        const { content, fileName } = found;
        const fileExtension = await getFileExtension(fileName);

        return (
            <block
                controls={[
                    element.state.visible
                        ? {
                              label: 'Hide title & link',
                              icon: ContentKitIcon.EyeOff,
                              onPress: {
                                  action: 'hide',
                              },
                          }
                        : {
                              label: 'Show title & link',
                              icon: ContentKitIcon.Eye,
                              onPress: {
                                  action: 'show',
                              },
                          },
                ]}
            >
                <card
                    title={element.state.visible ? url : ''}
                    onPress={
                        element.state.visible
                            ? {
                                  action: '@ui.url.open',
                                  url,
                              }
                            : { action: 'null' }
                    }
                    icon={
                        context.environment.integration.urls.icon ? (
                            <image
                                source={{
                                    url: context.environment.integration.urls.icon,
                                }}
                                aspectRatio={1}
                            />
                        ) : undefined
                    }
                >
                    {content ? (
                        <codeblock
                            content={content.toString()}
                            lineNumbers={true}
                            syntax={fileExtension}
                        />
                    ) : null}
                </card>
            </block>
        );
    },
});

export default createIntegration({
    components: [embedBlock],
});
