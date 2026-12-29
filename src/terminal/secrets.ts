import { el, link } from '../utils/dom';
import type { Print } from './commands';

type Secret = [command: RegExp, answer: (print: Print, email: string) => void];

/** Commands that no list mentions. The first one that matches answers. */
const SECRETS: Secret[] = [
    [/^sudo hire( saed( yousef)?)?$/, (print, email) => {
        const mail = link(email, `mailto:${email}?subject=${encodeURIComponent('sudo hire saed')}`);
        print(['', el('span', 'tp-strong', 'Permission granted.'), ' Opening your mail app. If nothing happens, write to ', mail, '.']);
        mail.click();
    }],
    [/^sudo\b/, print => { print(['', 'You are not root here. Only one sudo command works: sudo hire saed']); }],
    [/^rm\b/, print => { print(['', 'Nice try. There are backups.']); }],
    [/^(vi|vim|nano|emacs)\b/, print => { print(['', 'I would let you in, but you might never get out.']); }],
    [/^(exit|quit|logout)$/, print => { print(['', 'You only just got here.']); }]
];

export interface Secrets {
    /** Answers if the command is a secret one, and counts it the first time. */
    answer: (command: string, print: Print) => boolean;
    progress: () => string;
}

export function createSecrets(email: string): Secrets {
    const found = new Set<Secret>();
    const progress = (): string => `${found.size} of ${SECRETS.length} secrets found`;

    return {
        progress,
        answer(command, print) {
            const secret = SECRETS.find(([pattern]) => pattern.test(command));
            if (!secret) {
                return false;
            }

            secret[1](print, email);
            if (!found.has(secret)) {
                found.add(secret);
                print(['', el('span', 'tp-live', `${progress()}.`)]);
                if (found.size === SECRETS.length) {
                    print(['', 'That was all of them. You look behind things to see how they work, and I like working with people like that. Write to me: ',
                        link(email, `mailto:${email}?subject=${encodeURIComponent('I found all the secrets')}`)]);
                }
            }
            return true;
        }
    };
}
