// Import the built package as a Node ESM consumer, not the TypeScript source.
import { GitBookAPI, GitBookAPIError, SPACE_TITLE_MAX_LENGTH, type Space } from '@gitbook/api';

export async function getSpace(client: GitBookAPI, id: string): Promise<Space> {
    const response = await client.spaces.getSpaceById(id);
    return response.data;
}

export const titleLimit: number = SPACE_TITLE_MAX_LENGTH;

// @ts-expect-error The error constructor must not silently resolve to any.
export const invalidError: symbol = GitBookAPIError;
