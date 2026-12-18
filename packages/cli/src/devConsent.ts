import prompts from 'prompts';

export interface DevConsentInput {
    integrationName: string;
    /** Route events from every installation, not only the owning organization's. */
    all: boolean;
    /** A tunnel the developer brings, instead of a Cloudflare quick tunnel. */
    tunnelUrl?: string;
}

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
        'GitBook sends every event with a token that is only valid for this session.',
        'The local dev server behind this tunnel rejects any request without it.',
    ].join('\n');
}

/**
 * Ask the developer to confirm the development session. `--yes` confirms it up front; without
 * it, a non-interactive run (CI, a coding agent) is refused rather than opening a tunnel.
 */
export async function confirmDevSession(
    input: DevConsentInput & {
        yes: boolean;
        interactive?: boolean;
        ask?: (message: string) => Promise<boolean>;
        print?: (message: string) => void;
    },
): Promise<boolean> {
    const {
        yes,
        interactive = isInteractive(),
        ask = askConfirmation,
        print = (message) => console.log(message),
    } = input;

    print(getDevConsentMessage(input));
    if (yes) {
        return true;
    }

    if (!interactive) {
        throw new Error(
            'Refusing to start a development session without confirmation in a non-interactive environment. Pass --yes to confirm.',
        );
    }

    return ask(input.all ? 'Continue for all installations?' : 'Continue?');
}

function isInteractive() {
    return Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI);
}

async function askConfirmation(message: string) {
    const response = await prompts({ type: 'confirm', name: 'confirm', message, initial: false });
    // `confirm` is undefined when the prompt is aborted (Ctrl+C).
    return response.confirm === true;
}
