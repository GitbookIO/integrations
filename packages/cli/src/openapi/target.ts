import prompts from 'prompts';

import { getAPIClient } from '../remote';

const CAN_PROMPT = Boolean(process.stdin.isTTY);
// Not a valid slug, so it can't clash with an existing specification.
const NEW_SPEC = ':new';
// ponytail: first page only (1000 items), paginate if an organization outgrows it.
const LIST_LIMIT = 1000;

export interface PublishTarget {
    organization: string;
    spec: string;
    /** Whether the file is previewed on `site` instead of published live. */
    preview: boolean;
    /** The site to preview on, or the site that owns the specification when publishing live. Always set for a preview. */
    site?: string;
}

// Asks only for missing options and only in a terminal, so complete commands in scripts and CI never wait.
export async function resolvePublishTarget({
    options,
    canPreview,
}: {
    options: {
        organization?: string;
        spec?: string;
        preview?: boolean;
        site?: string;
    };
    canPreview: boolean;
}): Promise<PublishTarget> {
    const missing = [
        !options.organization && '-o, --organization <organization>',
        !options.spec && '-s, --spec <spec>',
        options.preview && !options.site && '--site <site>',
    ].filter(Boolean);
    if (missing.length === 0) {
        return {
            organization: options.organization!,
            spec: options.spec!,
            preview: Boolean(options.preview),
            site: options.site,
        };
    }
    if (!CAN_PROMPT) {
        throw new Error(`required option '${missing[0]}' not specified`);
    }

    const api = await getAPIClient(true);

    const organization =
        options.organization ??
        (await choose({
            message: 'Organization',
            choices: (
                await api.orgs.listOrganizationsForAuthenticatedUser({
                    limit: LIST_LIMIT,
                })
            ).data.items.map((org) => ({
                title: org.title,
                description: org.id,
                value: org.id,
            })),
        }));

    const preview =
        options.preview ??
        (canPreview &&
            (await ask<boolean>({
                type: 'select',
                message: 'Publish to',
                choices: [
                    { title: 'Preview on a site', value: true },
                    { title: 'Live', value: false },
                ],
            })));

    const site = preview
        ? (options.site ??
          (await choose({
              message: 'Site',
              choices: (
                  await api.orgs.listSites(organization, { limit: LIST_LIMIT })
              ).data.items.map((site) => ({
                  title: site.title,
                  description: site.id,
                  value: site.id,
              })),
          })))
        : options.site;

    let spec =
        options.spec ??
        (await choose({
            message: 'Specification',
            choices: [
                ...(
                    await api.orgs.listOpenApiSpecs(organization, { limit: LIST_LIMIT })
                ).data.items.map((spec) => ({ title: spec.slug, value: spec.slug })),
                // A live publish creates the specification when it doesn't exist; a preview can't.
                ...(preview ? [] : [{ title: 'New specification…', value: NEW_SPEC }]),
            ],
        }));
    if (spec === NEW_SPEC) {
        spec = await ask<string>({ type: 'text', message: 'Specification name' });
    }

    return { organization, spec, preview, site };
}

async function choose({
    message,
    choices,
}: {
    message: string;
    choices: prompts.Choice[];
}): Promise<string> {
    if (choices.length === 0) {
        throw new Error(`No ${message.toLowerCase()} to choose from.`);
    }
    return ask<string>({
        type: 'autocomplete',
        message,
        choices,
        suggest: async (input: string, all: prompts.Choice[]) =>
            all.filter((choice) => choice.title.toLowerCase().includes(input.toLowerCase())),
    });
}

async function ask<T>(question: Omit<prompts.PromptObject, 'name'>): Promise<T> {
    const { value } = await prompts(
        { ...question, name: 'value' },
        {
            onCancel: () => {
                throw new Error('Cancelled.');
            },
        },
    );
    return value;
}
