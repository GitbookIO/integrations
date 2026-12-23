import { RuntimeEnvironment, RuntimeContext } from '@gitbook/runtime';

export interface GithubInstallation {
    id: number;
    /** Login of the GitHub user or organization the app is installed on. */
    account: string;
}

export interface GithubInstallationConfiguration {
    /** GitHub installations the user who connected can access. */
    installations?: GithubInstallation[];
    /** IDs of the installations files are read from. */
    selected_installations?: string[];
}

export type GithubRuntimeEnvironment = RuntimeEnvironment<GithubInstallationConfiguration>;
export type GithubRuntimeContext = RuntimeContext<GithubRuntimeEnvironment>;
