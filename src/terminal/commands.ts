import type { PortfolioData } from '../types';
import { el, joined, link } from '../utils/dom';
import { openSection } from './animation';

type Row = [label: string, ...value: Array<Node | string>];

export interface Command {
    help: string;
    run: () => Row[];
    /** Shows something on the page while a spinner runs, before the output is printed. */
    open?: (spinner?: HTMLElement) => Promise<void>;
    loading?: string;
}

/** A command inside the text that can be clicked instead of typed. */
function runButton(name: string): HTMLElement {
    const button = el('button', 'text-button', name);
    button.type = 'button';
    button.dataset.run = name;
    return button;
}

export function createCommands(
    { profile, experiences, education, skills, projects, recommendations }: PortfolioData,
    references: HTMLElement | null
): Record<string, Command> {
    const commands: Record<string, Command> = {
        whoami: {
            help: 'who I am, in short',
            run: () => [
                ...profile.about.map((paragraph, index): Row => ['', index === 0 ? el('span', 'tp-strong', paragraph) : paragraph]),
                ...education.map((item): Row => ['', `${item.degree} in ${item.field}, ${item.institution}, ${item.start} to ${item.end}.`]),
                ['', `${recommendations.length} people I worked with wrote about me. Run `, runButton('references'), ' to read it.']
            ]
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
        references: {
            help: 'what people say about me',
            loading: `loading ${recommendations.length} references`,
            open: spinner => openSection(references, spinner),
            run: () => [['', `${recommendations.length} references, right below.`]]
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
                ['clear', 'empty the screen']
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
