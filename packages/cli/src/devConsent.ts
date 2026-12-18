import prompts from 'prompts';

export interface DevConsentInput {
    integrationName: string;
    /** Route events from every installation, not only the owning organization's. */
    all: boolean;
    /** A tunnel the developer brings, instead of a Cloudflare quick tunnel. */
    tunnelUrl?: string;
}

/**
 * Seconds a development session lasts before GitBook routes events back to production, or
 * `null` for a session that lasts until the CLI stops it.
 */
export type DevSessionExpiry = number | null;

/** Longest expiry GitBook accepts. */
export const MAX_DEV_SESSION_EXPIRY = 24 * 60 * 60;

/** Expiry used when the developer doesn't choose one. */
export const DEFAULT_DEV_SESSION_EXPIRY: DevSessionExpiry = 60 * 60;

/** Expiries offered when asking, in order. */
export const DEV_SESSION_EXPIRY_CHOICES: DevSessionExpiry[] = [15 * 60, 60 * 60, null];

/**
 * What `gitbook integration dev` is about to do, as shown before asking for consent.
 */
export function getDevConsentMessage(input: DevConsentInput): string {
    const { integrationName, all, tunnelUrl } = input;
    return [
        'gitbook integration dev will:',
        tunnelUrl
            ? `  • Route traffic from ${tunnelUrl} to this machine`
            : '  • Open a public Cloudflare tunnel to this machine',
        all
            ? `  • Route integration events from all installations of ${integrationName} to it`
            : '  • Route integration events from your organization to it',
        '',
        `GitBook encrypts every event with a key only this session holds, so ${tunnelUrl ? 'your tunnel provider' : 'Cloudflare'} can't read it.`,
        "The local dev server behind this tunnel rejects any request it can't decrypt.",
    ].join('\n');
}

/**
 * Ask the developer to confirm the development session and choose when it expires.
 * `--yes` confirms it up front, with `expiry` or the default expiry; without it, a
 * non-interactive run (CI, a coding agent) is refused rather than opening a tunnel.
 *
 * Returns the chosen expiry, or `undefined` if the developer declined.
 */
export async function confirmDevSession(
    input: DevConsentInput & {
        yes: boolean;
        /** Expiry passed with `--expiry`; the developer is asked for one if not set. */
        expiry?: DevSessionExpiry;
        interactive?: boolean;
        ask?: (message: string) => Promise<boolean>;
        askExpiry?: () => Promise<DevSessionExpiry | undefined>;
        print?: (message: string) => void;
    },
): Promise<{ expiry: DevSessionExpiry } | undefined> {
    const {
        yes,
        interactive = isInteractive(),
        ask = askConfirmation,
        askExpiry = askExpiryChoice,
        print = (message) => console.log(message),
    } = input;

    print(getDevConsentMessage(input));
    if (yes) {
        return { expiry: input.expiry === undefined ? DEFAULT_DEV_SESSION_EXPIRY : input.expiry };
    }

    if (!interactive) {
        throw new Error(
            'Refusing to start a development session without confirmation in a non-interactive environment. Pass --yes to confirm.',
        );
    }

    const expiry = input.expiry === undefined ? await askExpiry() : input.expiry;
    if (expiry === undefined) {
        return undefined;
    }

    const confirmed = await ask(input.all ? 'Continue for all installations?' : 'Continue?');
    return confirmed ? { expiry } : undefined;
}

/**
 * Parse an expiry such as `15m`, `1h` or `never`, as passed with `--expiry`.
 */
export function parseDevSessionExpiry(value: string): DevSessionExpiry {
    if (value === 'never') {
        return null;
    }

    const match = /^(\d+)(m|h)$/.exec(value);
    const seconds = match ? Number(match[1]) * (match[2] === 'h' ? 3600 : 60) : NaN;
    if (!(seconds >= 60 && seconds <= MAX_DEV_SESSION_EXPIRY)) {
        throw new Error('Must be a duration from 1m to 24h, such as 15m or 1h, or never.');
    }
    return seconds;
}

/**
 * Describe an expiry for the developer, e.g. "1 hour" or "No expiry".
 */
export function formatDevSessionExpiry(expiry: DevSessionExpiry): string {
    if (expiry === null) {
        return 'No expiry';
    }
    if (expiry % 3600 === 0) {
        const hours = expiry / 3600;
        return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    }
    const minutes = Math.round(expiry / 60);
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

function isInteractive() {
    return Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI);
}

async function askConfirmation(message: string) {
    const response = await prompts({ type: 'confirm', name: 'confirm', message, initial: false });
    // `confirm` is undefined when the prompt is aborted (Ctrl+C).
    return response.confirm === true;
}

async function askExpiryChoice(): Promise<DevSessionExpiry | undefined> {
    const response = await prompts({
        type: 'select',
        name: 'expiry',
        message: 'End the session after',
        choices: DEV_SESSION_EXPIRY_CHOICES.map((expiry) => ({
            title: formatDevSessionExpiry(expiry),
            value: expiry,
        })),
        initial: DEV_SESSION_EXPIRY_CHOICES.indexOf(DEFAULT_DEV_SESSION_EXPIRY),
    });
    // `expiry` is missing when the prompt is aborted (Ctrl+C).
    return 'expiry' in response ? response.expiry : undefined;
}
