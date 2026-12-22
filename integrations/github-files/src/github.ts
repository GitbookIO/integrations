import type { RuntimeContext } from '@gitbook/runtime';

export interface GithubProps {
    url: string;
}

/**
 * Extract the parts from a github URL
 */
export const splitGithubUrl = (url: string) => {
    if (!url) {
        return undefined;
    }

    let urlObject: URL;
    try {
        urlObject = new URL(url);
    } catch {
        return undefined;
    }

    // Check if the URL is a valid GitHub URL
    if (urlObject.hostname !== 'github.com') {
        return undefined;
    }

    const baseRegex = /([\w-]+)\/([a-zA-Z0-9._-]+)\/blob\/(.+)$/;
    // Keep the hash part of the URL for lines detection
    const path = `${urlObject.pathname}${urlObject.hash}`;
    const baseMatch = path.match(baseRegex);

    if (!baseMatch) {
        return undefined;
    }

    const orgName = baseMatch[1];
    const repoName = baseMatch[2];
    const restOfPath = baseMatch[3];

    let lines: number[] = [];
    let pathWithoutLines = restOfPath;

    // Get the lines from the URL
    const lineNumberRegex = /#L(\d+)(?:-L(\d+))?$/;
    const lineMatch = restOfPath.match(lineNumberRegex);

    if (lineMatch) {
        const startLine = Number.parseInt(lineMatch[1], 10);
        const endLine = lineMatch[2] ? Number.parseInt(lineMatch[2], 10) : startLine;
        lines = [startLine, endLine];
        pathWithoutLines = restOfPath.replace(lineNumberRegex, '');
    }

    // Split the remaining path to separate ref from file path
    const pathParts = pathWithoutLines.split('/');

    // The first part is always the ref (branch/tag)
    const ref = pathParts[0];

    // Everything after the first part is the file path
    const fileName = pathParts.slice(1).join('/');

    return {
        orgName,
        repoName,
        fileName,
        ref,
        lines,
    };
};

const getLinesFromGithubFile = (content: string[], lines: number[]) => {
    return content.slice(lines[0] - 1, lines[1]);
};

/**
 * Authenticate as the OAuth app itself, never as a user: GitHub only returns public data, with a
 * higher rate limit than anonymous requests.
 */
const getHeaders = (context: RuntimeContext) => {
    const { CLIENT_ID, CLIENT_SECRET } = context.environment.secrets;
    return {
        'User-Agent': 'request',
        Authorization: `Basic ${btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)}`,
    };
};

const getGithubApiResponse = async (headers: Record<string, string>, baseURL: string) => {
    const res = await fetch(baseURL, { headers }).catch((err) => {
        throw new Error(`Error fetching content from ${baseURL}. ${err}`);
    });

    if (!res.ok) {
        // GitHub also uses 403 for rate limits. Throw so the empty fallback isn't cached.
        const isRateLimited =
            res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after');
        if ((res.status === 403 && !isRateLimited) || res.status === 404) {
            return false;
        }
        throw new Error(`Response status from ${baseURL}: ${res.status}`);
    }

    const body = await res.text();
    return atob(JSON.parse(body).content);
};

const fetchGithubFile = async (
    orgName: string,
    repoName: string,
    file: string,
    ref: string,
    context: RuntimeContext,
) => {
    const baseURL = `https://api.github.com/repos/${orgName}/${repoName}/contents/${file}?ref=${ref}`;

    return await getGithubApiResponse(getHeaders(context), baseURL);
};

export const getGithubContent = async (url: string, context: RuntimeContext) => {
    const urlObject = splitGithubUrl(url);
    if (!urlObject) {
        return;
    }

    let content = await fetchGithubFile(
        urlObject.orgName,
        urlObject.repoName,
        urlObject.fileName,
        urlObject.ref,
        context,
    );

    if (content) {
        if (urlObject.lines.length > 0) {
            const contentArray = content.split('\n');
            const splitContent = getLinesFromGithubFile(contentArray, urlObject.lines);

            content = splitContent.join('\n');
        }
    }

    return { content, fileName: urlObject.fileName };
};
