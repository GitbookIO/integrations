import * as jwt from '@tsndr/cloudflare-worker-jwt';
import { Router } from 'itty-router';
import { EncryptJWT, jwtDecrypt, errors } from 'jose';

import { GitBookAPIError, IntegrationInstallationConfiguration } from '@gitbook/api';
import {
    createIntegration,
    FetchEventCallback,
    Logger,
    RuntimeContext,
    RuntimeEnvironment,
    createComponent,
    IntegrationError,
} from '@gitbook/runtime';

const logger = Logger('auth0.visitor-auth');

type Auth0RuntimeEnvironment = RuntimeEnvironment<{}, Auth0SiteInstallationConfiguration>;

type Auth0RuntimeContext = RuntimeContext<Auth0RuntimeEnvironment>;

type Auth0SiteInstallationConfiguration = {
    client_id?: string;
    issuer_base_url?: string;
    client_secret?: string;
    enrich_session?: boolean;
    logout_url?: string;
    redirect_to_site_on_logout?: boolean;
};

type Auth0State = Auth0SiteInstallationConfiguration;

type Auth0Props = {
    installation: {
        configuration?: IntegrationInstallationConfiguration;
    };
    siteInstallation?: {
        configuration?: Auth0SiteInstallationConfiguration;
    };
};

type Auth0TokenResponseData = {
    access_token?: string;
    refresh_token?: string;
    token_type: 'Bearer';
    expires_in: number;
};

type Auth0TokenResponseError = {
    error: string;
    error_description: string;
};

export type Auth0Action = { action: 'save.config' };

const getDomainWithHttps = (url: string): string => {
    if (url.startsWith('https://')) {
        return url;
    } else if (url.startsWith('http://')) {
        return url.replace('http', 'https');
    } else {
        return `https://${url}`;
    }
};

const configBlock = createComponent<Auth0Props, Auth0State, Auth0Action, Auth0RuntimeContext>({
    componentId: 'config',
    initialState: (props) => {
        const siteInstallation = props.siteInstallation;
        return {
            client_id: siteInstallation?.configuration?.client_id || '',
            issuer_base_url: siteInstallation?.configuration?.issuer_base_url || '',
            client_secret: siteInstallation?.configuration?.client_secret || '',
            enrich_session: siteInstallation?.configuration?.enrich_session || false,
            logout_url: siteInstallation?.configuration?.logout_url || '',
            redirect_to_site_on_logout:
                siteInstallation?.configuration?.redirect_to_site_on_logout || false,
        };
    },
    action: async (element, action, context) => {
        switch (action.action) {
            case 'save.config':
                const { api, environment } = context;
                const siteInstallation = assertSiteInstallation(environment);

                const configurationBody = {
                    ...siteInstallation.configuration,
                    client_id: element.state.client_id,
                    client_secret: element.state.client_secret,
                    issuer_base_url: getDomainWithHttps(element.state.issuer_base_url ?? ''),
                    enrich_session: element.state.enrich_session,
                    logout_url: element.state.logout_url
                        ? getDomainWithHttps(element.state.logout_url)
                        : undefined,
                    redirect_to_site_on_logout: element.state.redirect_to_site_on_logout,
                };

                await api.integrations.updateIntegrationSiteInstallation(
                    siteInstallation.integration,
                    siteInstallation.installation,
                    siteInstallation.site,
                    {
                        configuration: {
                            ...configurationBody,
                        },
                    },
                );

                return { type: 'complete' };
        }
    },
    render: async (element, context) => {
        const siteInstallation = context.environment.siteInstallation;

        const VACallbackURL = `${siteInstallation?.urls?.publicEndpoint}/visitor-auth/response`;
        return (
            <configuration>
                <box>
                    <markdown content="### Auth0 application" />
                    <vstack>
                        <input
                            label="Auth0 Domain"
                            hint={
                                <text>
                                    The Auth0 domain (also known as tenant).
                                    <link
                                        target={{
                                            url: 'https://auth0.com/docs/get-started/applications/application-settings',
                                        }}
                                    >
                                        {' '}
                                        More Details
                                    </link>
                                </text>
                            }
                            element={<textinput state="issuer_base_url" placeholder="Domain" />}
                        />

                        <input
                            label="Client ID"
                            hint={
                                <text>
                                    The unique identifier of your Auth0 application.
                                    <link
                                        target={{
                                            url: 'https://auth0.com/docs/get-started/applications/application-settings',
                                        }}
                                    >
                                        {' '}
                                        More Details
                                    </link>
                                </text>
                            }
                            element={<textinput state="client_id" placeholder="Client ID" />}
                        />

                        <input
                            label="Client Secret"
                            hint={
                                <text>
                                    The secret used for signing and validating tokens.
                                    <link
                                        target={{
                                            url: 'https://auth0.com/docs/get-started/applications/application-settings',
                                        }}
                                    >
                                        {' '}
                                        More Details
                                    </link>
                                </text>
                            }
                            element={
                                <textinput state="client_secret" placeholder="Client Secret" />
                            }
                        />

                        <input
                            label="Add Callback URL"
                            hint={
                                <text>
                                    Add this URL to the{' '}
                                    <text style="bold">Allowed Callback URLs</text> section in your
                                    application's settings in Auth0.
                                </text>
                            }
                            element={<codeblock content={VACallbackURL} />}
                        />
                    </vstack>
                    <divider size="medium" />

                    <markdown content="### Visitor authentication settings" />
                    <input
                        label="Include claims in JWT token"
                        hint="Enhance the user's site navigation experience based on user information and attributes provided by your Auth0 authorization backend."
                        element={<switch state="enrich_session" />}
                    />

                    <divider size="medium" />

                    <markdown content="### Logout" />
                    <vstack>
                        <input
                            label="Auth0 Logout URL"
                            hint={
                                <text>
                                    The Auth0 logout endpoint visitors are sent to when they sign
                                    out of the site. Leave empty to only end their GitBook session.
                                    <link
                                        target={{
                                            url: 'https://auth0.com/docs/authenticate/login/logout/log-users-out-of-auth0',
                                        }}
                                    >
                                        {' '}
                                        More Details
                                    </link>
                                </text>
                            }
                            element={
                                <textinput
                                    state="logout_url"
                                    placeholder={`${
                                        element.state.issuer_base_url ||
                                        'https://your-tenant.auth0.com'
                                    }/v2/logout`}
                                />
                            }
                        />

                        <input
                            label="Return to the site after logout"
                            hint={
                                <text>
                                    Return visitors to your site once they are logged out. Requires
                                    your site's URL in the{' '}
                                    <text style="bold">Allowed Logout URLs</text> section of your
                                    application's settings in Auth0.
                                </text>
                            }
                            element={<switch state="redirect_to_site_on_logout" />}
                        />
                    </vstack>

                    <input
                        label=""
                        hint=""
                        element={
                            <button
                                style="primary"
                                disabled={false}
                                label="Save"
                                tooltip="Save configuration"
                                onPress={{
                                    action: 'save.config',
                                }}
                            />
                        }
                    />
                </box>
            </configuration>
        );
    },
});

/**
 * Get the published content related urls.
 */
async function getPublishedContentUrls(context: Auth0RuntimeContext) {
    const organizationId = assertOrgId(context.environment);
    const siteInstallation = assertSiteInstallation(context.environment);
    const publishedContentData = await context.api.orgs.getSiteById(
        organizationId,
        siteInstallation.site,
    );

    return publishedContentData.data.urls;
}

function assertOrgId(environment: Auth0RuntimeEnvironment) {
    const orgId = environment.installation?.target?.organization;
    if (!orgId) {
        throw new Error('No org ID found');
    }

    return orgId;
}
function assertSiteInstallation(environment: Auth0RuntimeEnvironment) {
    const siteInstallation = environment.siteInstallation;
    if (!siteInstallation) {
        throw new Error('No site installation found');
    }

    return siteInstallation;
}

// Keep the share key out of the OAuth provider's readable state.
async function stateKey(context: Auth0RuntimeContext) {
    const secret = context.environment.signingSecrets.siteInstallation;
    if (!secret) {
        throw new IntegrationError('configuration_required');
    }
    return new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode('auth0-state:' + secret)),
    );
}

async function resolveSharedURL(context: Auth0RuntimeContext, location: string) {
    const site = assertSiteInstallation(context.environment).site;
    // Never log the location: it contains the share key.
    const reject = (reason: string) => {
        logger.info('rejected the shared return URL', { site, reason });
        return null;
    };

    if (!URL.canParse(location)) {
        return reject('invalid_url');
    }
    const url = new URL(location);
    if (url.protocol !== 'https:' || url.username || url.password) {
        return reject('invalid_url');
    }
    try {
        let { data } = await context.api.urls.resolvePublishedContentByUrl({
            url: url.origin + url.pathname,
        });
        // A non-canonical path redirects before its share link is verified, so check the target.
        if ('redirect' in data && data.target === 'content') {
            const target = new URL(data.redirect);
            if (target.origin !== url.origin) {
                return reject('redirect_to_other_origin');
            }
            ({ data } = await context.api.urls.resolvePublishedContentByUrl({
                url: target.origin + target.pathname,
            }));
        }
        if ('redirect' in data) {
            return reject('unexpected_redirect');
        }
        if (
            data.site !== site ||
            data.organization !== assertOrgId(context.environment) ||
            !data.shareKey ||
            data.preview ||
            new URL(data.canonicalUrl).origin !== url.origin ||
            !(url.pathname + '/').startsWith(data.siteBasePath)
        ) {
            return reject('site_mismatch');
        }
        return url;
    } catch (error) {
        if (error instanceof GitBookAPIError && [400, 401, 403, 404].includes(error.code)) {
            return reject(`api_${error.code}`);
        }
        throw error;
    }
}

async function callbackURL(context: Auth0RuntimeContext, state: string) {
    if (state.startsWith('share:')) {
        try {
            const { payload } = await jwtDecrypt(state.slice(6), await stateKey(context), {
                audience: assertSiteInstallation(context.environment).site,
                keyManagementAlgorithms: ['dir'],
                contentEncryptionAlgorithms: ['A256GCM'],
            });
            return typeof payload.location === 'string'
                ? resolveSharedURL(context, payload.location)
                : null;
        } catch (error) {
            if (error instanceof errors.JOSEError) {
                logger.info('rejected the Auth0 state', {
                    site: assertSiteInstallation(context.environment).site,
                    reason: error.code,
                });
                return null;
            }
            throw error;
        }
    }
    const { published } = await getPublishedContentUrls(context);
    if (!published) {
        return null;
    }
    const url = new URL(published + (state && !state.startsWith('/') ? '/' : '') + state);
    return url.origin === new URL(published).origin ? url : null;
}

/**
 * Log the visitor out of Auth0 when a logout URL is configured, and otherwise send them
 * straight back to the site.
 */
async function handleLogout(
    context: Auth0RuntimeContext,
    siteInstallation: ReturnType<typeof assertSiteInstallation>,
    location?: string,
): Promise<Response> {
    const configuration = siteInstallation.configuration;
    const siteURL = location?.startsWith('https://')
        ? (await resolveSharedURL(context, location))?.href
        : (await getPublishedContentUrls(context)).published;
    const logoutURL = configuration.logout_url;

    if (logoutURL) {
        try {
            const url = new URL(logoutURL);

            // `returnTo` has to be allowlisted in Auth0, so it is only sent when the site
            // admin opted in.
            if (configuration.redirect_to_site_on_logout && configuration.client_id && siteURL) {
                url.searchParams.set('client_id', configuration.client_id);
                url.searchParams.set('returnTo', siteURL);
            }

            logger.info('redirecting the visitor to the configured Auth0 logout endpoint');
            return Response.redirect(url.toString());
        } catch (error) {
            logger.error(`invalid Auth0 logout URL configured: ${logoutURL}`, error);
        }
    }

    // Nothing to log out of upstream: send the visitor to the site root.
    logger.info('redirecting the visitor to the site without logging them out of Auth0');
    if (!siteURL) {
        throw new IntegrationError('invalid_input');
    }
    return Response.redirect(siteURL);
}

const handleFetchEvent: FetchEventCallback<Auth0RuntimeContext> = async (request, context) => {
    const { environment } = context;
    const siteInstallation = assertSiteInstallation(environment);
    const installationURL = siteInstallation.urls?.publicEndpoint;
    if (installationURL) {
        const router = Router({
            base: new URL(installationURL).pathname,
        });

        router.get('/visitor-auth/response', async (request) => {
            if ('site' in siteInstallation && siteInstallation.site) {
                const state = request.query.state ?? '';
                const url = typeof state === 'string' ? await callbackURL(context, state) : null;
                if (!url) {
                    return new Response('Invalid or expired site return URL', { status: 400 });
                }

                const includeClaimsInToken = siteInstallation?.configuration.enrich_session;
                const issuerBaseUrl = siteInstallation?.configuration.issuer_base_url;
                const clientId = siteInstallation?.configuration.client_id;
                const clientSecret = siteInstallation?.configuration.client_secret;

                if (!clientId || !clientSecret || !issuerBaseUrl) {
                    return new Response(
                        'Error: Either client id, client secret or issuer base url is missing',
                        {
                            status: 400,
                        },
                    );
                }

                const searchParams = new URLSearchParams({
                    grant_type: 'authorization_code',
                    client_id: clientId,
                    client_secret: clientSecret,
                    code: `${request.query.code}`,
                    redirect_uri: `${installationURL}/visitor-auth/response`,
                });
                const accessTokenURL = `${issuerBaseUrl}/oauth/token/`;
                const auth0TokenResp = await fetch(accessTokenURL, {
                    method: 'POST',
                    headers: { 'content-type': 'application/x-www-form-urlencoded' },
                    body: searchParams,
                });

                if (!auth0TokenResp.ok) {
                    if (auth0TokenResp.headers.get('content-type')?.includes('application/json')) {
                        const errorResponse = await auth0TokenResp.json<Auth0TokenResponseError>();
                        logger.debug(JSON.stringify(errorResponse, null, 2));
                        logger.debug(
                            `Did not receive access token. Error: ${
                                (errorResponse && errorResponse.error) || ''
                            } ${(errorResponse && errorResponse.error_description) || ''}`,
                        );
                    }
                    return new Response('Error: Could not fetch token from Auth0', {
                        status: 401,
                    });
                }

                const auth0TokenData = await auth0TokenResp.json<Auth0TokenResponseData>();
                let userInfo;
                if (includeClaimsInToken) {
                    // Auth0 returns an opaque access token (i.e., one that doesn't include user or custom claims) when
                    // exchanging an authorization code for a token—unless an audience (aud parameter) is set to a valid
                    // Auth0 API application during the authorization request.
                    // In this case, since we only request a token to verify authentication and generate the VA,
                    // there is no valid API target to specify as audience.
                    // As a result, we must call the /userinfo endpoint (an OIDC-compliant endpoint) to retrieve user claims.
                    //
                    // An alternative approach would be to request an ID Token using the Implicit Grant flow (with form post).
                    // However, many authentication providers discourage this method in favor of the Authorization Code flow.
                    // Additionally, some customers may disable the Implicit Grant flow in their Auth0 application.
                    // Therefore, retrieving user data via the /userinfo endpoint is a more robust solution.
                    if (!auth0TokenData.access_token) {
                        return new Response('Error: No Access Token found in response from Auth0', {
                            status: 401,
                        });
                    }

                    const userInfoURL = `${issuerBaseUrl}/userinfo/`;
                    const userInfoResp = await fetch(userInfoURL, {
                        method: 'GET',
                        headers: { Authorization: `Bearer ${auth0TokenData.access_token}` },
                    });

                    if (!userInfoResp.ok) {
                        return new Response('Error: Unable to fetch user info from Auth0', {
                            status: 401,
                        });
                    }

                    userInfo = await userInfoResp.json<Record<string, any>>();
                }

                const privateKey = context.environment.signingSecrets.siteInstallation;
                if (!privateKey) {
                    return new Response('Error: Missing private key from site installation', {
                        status: 400,
                    });
                }

                try {
                    const minimumExp = Math.floor(Date.now() / 1000) + 60 * 60;
                    const upstreamAccessTokenExp =
                        Math.floor(Date.now() / 1000) + auth0TokenData.expires_in;
                    const jwtToken = await jwt.sign(
                        {
                            ...userInfo,
                            exp: Math.max(minimumExp, upstreamAccessTokenExp),
                        },
                        privateKey,
                    );

                    url.searchParams.set('jwt_token', jwtToken);

                    return Response.redirect(url.toString());
                } catch (e) {
                    return new Response('Error: Could not sign JWT token', {
                        status: 500,
                    });
                }
            }
        });

        let response;
        try {
            response = await router.handle(request, context);
        } catch (error: any) {
            logger.error('error handling request', error);
            return new Response(error.message, {
                status: error.status || 500,
            });
        }

        if (!response) {
            return new Response(`No route matching ${request.method} ${request.url}`, {
                status: 404,
            });
        }

        return response;
    }
};

export default createIntegration({
    fetch: handleFetchEvent,
    components: [configBlock],
    fetch_visitor_authentication: async (event, context) => {
        const { environment } = context;
        const siteInstallation = assertSiteInstallation(environment);

        if (event.action === 'logout') {
            return handleLogout(context, siteInstallation, event.location);
        }

        const installationURL = siteInstallation.urls.publicEndpoint;
        const configuration = siteInstallation.configuration;

        const issuerBaseUrl = configuration.issuer_base_url;
        const clientId = configuration.client_id;
        const location = event.location ?? '';
        if (!clientId || !issuerBaseUrl) {
            throw new IntegrationError('configuration_required');
        }

        const url = new URL(`${issuerBaseUrl}/authorize`);
        url.searchParams.append('client_id', clientId);
        url.searchParams.append('response_type', 'code');
        if (configuration.enrich_session) {
            url.searchParams.append('scope', 'openid');
        }
        url.searchParams.append('redirect_uri', `${installationURL}/visitor-auth/response`);
        const state = location.startsWith('https://')
            ? 'share:' +
              (await new EncryptJWT({ location })
                  .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                  .setAudience(siteInstallation.site)
                  .setExpirationTime('30m')
                  .encrypt(await stateKey(context)))
            : location;
        url.searchParams.append('state', state);

        // When present, include the `invitation` and `organization` search params in the authorize request to support Auth0 invitation flow.
        const additionalSearchParams = event.searchParams ?? {};
        if (additionalSearchParams.invitation && additionalSearchParams.organization) {
            url.searchParams.append('invitation', additionalSearchParams.invitation);
            url.searchParams.append('organization', additionalSearchParams.organization);
        }

        return Response.redirect(url.toString());
    },
});
