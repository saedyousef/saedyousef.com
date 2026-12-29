import type { PortfolioData } from '../types';
import { el, joined, link, prefersStill } from '../utils/dom';
import { createSpinner, openSection, pause } from './animation';
import { playPatch } from './patch';

export type Row = [label: string, ...value: Array<Node | string>];

/** Adds rows to the screen and returns their elements. */
export type Print = (...rows: Row[]) => HTMLElement[];

export interface Command {
    help: string;
    /** Either returns its output, or prints it step by step; the prompt comes back when it is done. */
    run: (print: Print) => Row[] | Promise<void> | void;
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

export function createCommands(data: PortfolioData, references: HTMLElement | null): Record<string, Command> {
    const { profile, experiences, skills, projects, recommendations } = data;
    const commands: Record<string, Command> = {
        whoami: {
            help: 'who I am, in short',
            run: () => whoami(data)
        },
        about: {
            help: 'more about how I work',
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
            run: print => playPatch(profile.patch, print)
        },
        references: {
            help: 'what people say about me',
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
            run: () => [
                ...Object.entries(commands).map(([name, command]): Row => [name, command.help]),
                ['clear', 'empty the screen'],
                ['', 'There are a few more. Developers tend to find them.']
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
