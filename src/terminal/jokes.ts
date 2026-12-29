import { el, link } from '../utils/dom';
import type { Print } from './commands';

type Joke = [command: RegExp, answer: (print: Print, email: string) => void];

/** Commands that no list mentions. The first one that matches answers. */
const JOKES: Joke[] = [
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

export function tellJoke(command: string, print: Print, email: string): boolean {
    const joke = JOKES.find(([pattern]) => pattern.test(command));
    joke?.[1](print, email);
    return joke !== undefined;
}
