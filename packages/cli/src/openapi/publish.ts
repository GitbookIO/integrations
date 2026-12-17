import * as fs from 'fs';
import { setTimeout as sleep } from 'timers/promises';
import * as api from '@gitbook/api';
import { getAPIClient } from '../remote';

/**
 * Publish an OpenAPI specification to GitBook from a URL.
 * If it already exists, it'll update it.
 */
export async function publishOpenAPISpecificationFromURL(args: {
    /**
     * The slug of the OpenAPI specification.
     */
    specSlug: string;
    /**
     * The organization to publish to.
     */
    organizationId: string;
    /**
     * The URL pointing to the OpenAPI specification.
     */
    url: string;
    /**
     * The site that owns the specification. Without it, the organization owns it.
     */
    siteId?: string;
}): Promise<api.OpenAPISpec> {
    const slug = validateSlug(args.specSlug);
    const api = await getAPIClient(true);
    const spec = await api.orgs.createOrUpdateOpenApiSpecBySlug(args.organizationId, slug, {
        source: {
            url: args.url,
        },
        site: args.siteId,
    });
    return spec.data;
}

/**
 * Publish an OpenAPI specification to GitBook from a file.
 * If it already exists, it'll update it.
 */
export async function publishOpenAPISpecificationFromFilepath(args: {
    /**
     * The slug of the OpenAPI specification.
     */
    specSlug: string;
    /**
     * The organization to publish to.
     */
    organizationId: string;
    /**
     * The path to the OpenAPI specification file.
     */
    filepath: string;
    /**
     * The site that owns the specification. Without it, the organization owns it.
     */
    siteId?: string;
}): Promise<api.OpenAPISpec> {
    const slug = validateSlug(args.specSlug);
    const api = await getAPIClient(true);
    const fileContent = await readOpenAPIFile(args.filepath);
    const spec = await api.orgs.createOrUpdateOpenApiSpecBySlug(args.organizationId, slug, {
        source: {
            text: fileContent,
        },
        site: args.siteId,
    });
    return spec.data;
}

const PREVIEW_PROCESSING_TIMEOUT_MS = 10 * 60 * 1000;
const PREVIEW_DEFAULT_RETRY_AFTER_SECONDS = 5;

// Uploads the file as a preview version that never goes live, then creates a site revision using it.
export async function previewOpenAPISpecificationFromFilepath(args: {
    specSlug: string;
    organizationId: string;
    siteId: string;
    filepath: string;
}): Promise<api.SiteRevision> {
    const slug = validateSlug(args.specSlug);
    const api = await getAPIClient(true);
    const fileContent = await readOpenAPIFile(args.filepath);
    const uploadVersion = () =>
        api.orgs.createOpenApiSpecVersion(args.organizationId, args.siteId, slug, {
            source: {
                text: fileContent,
            },
        });

    const deadline = Date.now() + PREVIEW_PROCESSING_TIMEOUT_MS;
    let version = await uploadVersion();
    // 202 means the file is still processing: sending the same request again waits on it.
    while (version.status === 202) {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
            throw new Error(
                `OpenAPI specification "${slug}" is still processing after ${PREVIEW_PROCESSING_TIMEOUT_MS / 60000} minutes. Run the command again to keep waiting.`,
            );
        }
        const retryAfterMs = Math.min(
            (Number(version.headers.get('Retry-After')) || PREVIEW_DEFAULT_RETRY_AFTER_SECONDS) *
                1000,
            remainingMs,
        );
        console.error(
            `OpenAPI specification "${slug}" is processing, checking again in ${Math.ceil(retryAfterMs / 1000)}s…`,
        );
        await sleep(retryAfterMs);
        version = await uploadVersion();
    }

    const revision = await api.orgs.createSiteRevision(args.organizationId, args.siteId, {
        openapi: { [slug]: version.data.id },
    });
    return revision.data;
}

/**
 * Read the OpenAPI specification file.
 */
async function readOpenAPIFile(filePath: string): Promise<string> {
    try {
        const fileContent = await fs.promises.readFile(filePath, 'utf8');
        return fileContent;
    } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
            throw new Error(`OpenAPI specification file not found: ${filePath}`);
        }
        throw error;
    }
}

const OPENAPISPEC_SLUG_REGEX = new RegExp(api.OPEN_APISPEC_SLUG_PATTERN);
/**
 * Validate the OpenAPI specification slug.
 * It should match the pattern and be between the minimum and maximum length.
 */
function validateSlug(specSlug: string) {
    if (!OPENAPISPEC_SLUG_REGEX.test(specSlug)) {
        throw new Error(
            `Invalid OpenAPI specification slug, must match pattern: ${api.OPEN_APISPEC_SLUG_PATTERN}`,
        );
    }

    if (
        specSlug.length < api.OPEN_APISPEC_SLUG_MIN_LENGTH ||
        specSlug.length > api.OPEN_APISPEC_SLUG_MAX_LENGTH
    ) {
        throw new Error(
            `Invalid OpenAPI specification slug, must be between ${api.OPEN_APISPEC_SLUG_MIN_LENGTH} and ${api.OPEN_APISPEC_SLUG_MAX_LENGTH} characters`,
        );
    }

    return specSlug;
}
