import { createBoard, type Result } from '../snake/play';
import type { PortfolioData } from '../types';
import { el, joined, link, prefersStill } from '../utils/dom';
import { createSpinner, openSection, pause } from './animation';
import { playPatch } from './patch';
import type { Secrets } from './secrets';

export type Row = [label: Node | string, ...value: Array<Node | string>];

/** Adds rows to the screen and returns their elements. */
export type Print = (...rows: Row[]) => HTMLElement[];

export interface Command {
    help: string;
    /** Has a button below the screen: only what the page does not show anyway. */
    button?: true;
    /**
     * Returns its output, or a promise when it prints step by step and the prompt has to wait for it,
     * or a function that stops it when it goes on while the prompt is there.
     */
    run: (print: Print) => Row[] | Promise<void> | (() => void) | void;
}

/** A command inside the text that can be clicked instead of typed. */
function runButton(name: string): HTMLElement {
    const button = el('button', 'text-button', name);
    button.type = 'button';
    button.dataset.run = name;
    return button;
}

async function loadReferences(section: HTMLElement, result: Row, print: Print): Promise<void> {
    const spinner = createSpinner();
    const [line] = print(['', spinner.element, ' loading references']);
    await pause(800);
    await openSection(section, spinner.element);
    spinner.stop();
    line.remove();
    print(result);
}

/** Also what the shell shows when it opens. */
export function whoami({ profile, education, recommendations }: PortfolioData): Row[] {
    return [
        ...profile.about.map((paragraph, index): Row => ['', index === 0 ? el('span', 'tp-strong', paragraph) : paragraph]),
        ...education.map((item): Row => ['', `${item.degree} in ${item.field}, ${item.institution}, ${item.start} to ${item.end}.`]),
        ['', `${recommendations.length} people I worked with wrote about me. Run `, runButton('references'), ' to read it.']
    ];
}

const PHONE_WEEKS = 26;

/** Lets the visitor play. On a phone it is only half a year, or the cells would be too small. */
function playSnake({ github }: PortfolioData, best: { eaten: number }, print: Print): (() => void) | void {
    const matches = (query: string): boolean => window.matchMedia?.(query).matches ?? false;
    const small = matches('(max-width: 760px)');
    const touch = matches('(pointer: coarse)');
    const calendar = small ? { ...github, weeks: github.weeks.slice(-PHONE_WEEKS) } : github;

    if (!calendar.weeks.length) {
        print(['', 'There is nothing to eat today.']);
        return;
    }

    const showResult = ({ eaten, total, state }: Result): void => {
        const number = (value: number): string => value.toLocaleString('en');
        const time = small ? 'half a year' : 'a year';
        const again = runButton('snake');
        print(
            ['', el('span', 'tp-strong', state === 'full'
                ? `You ate all ${number(total)} contributions. They took me ${time}.`
                : `You ate ${number(eaten)} of my ${number(total)} contributions. They took me ${time}.`)],
            ['', ...(best.eaten > 0 ? [eaten > best.eaten ? 'That is your new best. ' : `Your best is ${number(best.eaten)}. `] : []), 'Run ', again, ' to play again.']
        );
        best.eaten = Math.max(best.eaten, eaten);
        if (!touch) {
            again.focus({ preventScroll: true });
            // Whoever is still steering when it ends should not scroll the page away.
            const ended = performance.now();
            again.addEventListener('keydown', event => {
                if (event.key.startsWith('Arrow') && performance.now() - ended < 1000) {
                    event.preventDefault();
                }
            });
        }
    };

    const { element, stop } = createBoard(calendar, best.eaten, showResult);
    print(
        ['', touch
            ? 'Swipe over the calendar to steer. Eat as much as you can, and do not bite yourself.'
            : 'Steer with the arrow keys or WASD, M is for sound, stop with Esc. Eat as much as you can, and do not bite yourself.'],
        ['', element]
    );
    element.focus({ preventScroll: true });
    return stop;
}

export function createCommands(data: PortfolioData, references: HTMLElement | null, secrets: Secrets): Record<string, Command> {
    const { profile, experiences, skills, projects, recommendations } = data;
    const best = { eaten: 0 };
    const commands: Record<string, Command> = {
        whoami: {
            help: 'who I am, in short',
            run: () => whoami(data)
        },
        about: {
            help: 'more about how I work',
            button: true,
            run: () => profile.more.map((paragraph): Row => ['', paragraph])
        },
        experience: {
            help: 'where I worked',
            run: () => experiences.map(({ start, end, position, company }): Row => [
                [...new Set([start.slice(-4), end === 'Present' ? 'now' : end.slice(-4)])].join('-'),
                company === 'Freelance' ? position : `${position}, ${company}`
            ])
        },
        work: {
            help: 'things I built, with links',
            run: () => projects.map((project): Row => [
                '',
                ...joined([el('span', 'tp-strong', project.title), ...project.links.map(item => link(item.label, item.href))], '  '),
                '\n', project.description
            ])
        },
        skills: {
            help: 'what I work with',
            run: () => Object.entries(skills.skills).map(([group, items]): Row => [group, items.join(', ')])
        },
        patch: {
            help: `${profile.patch.apps} apps, ${profile.patch.minutes} minutes`,
            button: true,
            run: print => playPatch(profile.patch, print)
        },
        snake: {
            help: 'eat my GitHub contributions',
            button: true,
            run: print => playSnake(data, best, print)
        },
        references: {
            help: 'what people say about me',
            button: true,
            run: print => {
                const result: Row = ['', `${recommendations.length} references, right below.`];
                if (references?.hidden && !prefersStill()) {
                    return loadReferences(references, result, print);
                }
                void openSection(references);
                references?.scrollIntoView?.({ block: 'nearest' });
                return [result];
            }
        },
        contact: {
            help: 'how to reach me',
            run: () => [
                ['email', link(profile.contact.email, `mailto:${profile.contact.email}`)],
                ['github', link(profile.contact.github.replace('https://', ''), profile.contact.github)],
                ['linkedin', link(profile.contact.linkedin.replace('https://www.', ''), profile.contact.linkedin)]
            ]
        },
        help: {
            help: 'this list',
            button: true,
            run: () => [
                ...Object.entries(commands).map(([name, command]): Row => [runButton(name), command.help]),
                [runButton('clear'), 'empty the screen (Ctrl+L)'],
                ['', `There are a few more. ${secrets.progress()}.`]
            ]
        }
    };

    return commands;
}

export function renderRow([label, ...value]: Row): HTMLElement {
    return label
        ? el('div', 'tp-line', el('span', 'tp-label', label), el('span', 'tp-value', ...value))
        : el('div', 'tp-line tp-plain', ...value);
}
