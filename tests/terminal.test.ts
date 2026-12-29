import { beforeEach, describe, expect, it, vi } from 'vitest';
import { portfolio } from '../src/data';
import { openPage, text } from './helpers';

const { profile, education, recommendations } = portfolio;

function commandInput(): HTMLInputElement {
    return document.querySelector<HTMLInputElement>('.tp-input')!;
}

function run(command: string): void {
    commandInput().value = command;
    document.querySelector('.tp-form')!.dispatchEvent(new Event('submit', { cancelable: true }));
}

function press(key: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    commandInput().dispatchEvent(event);
    return event;
}

describe('terminal', () => {
    function start(): void {
        document.querySelector<HTMLButtonElement>('.tp-start')!.click();
    }

    beforeEach(() => {
        openPage();
        start();
    });

    it('stays closed until someone asks whoami?', () => {
        openPage();
        const shell = document.querySelector<HTMLElement>('.tp-shell')!;

        expect(text('.tp-start')).toBe('whoami?');
        expect(text('.tp-hint')).toBe('click me');
        expect(shell.hidden).toBe(true);

        start();
        expect(shell.hidden).toBe(false);
        expect(document.querySelector('.tp-start, .tp-hint')).toBeNull();
        expect(document.activeElement).toBe(commandInput());
    });

    it('opens with a short profile', () => {
        profile.about.forEach(paragraph => expect(text('.tp-lines')).toContain(paragraph));
        expect(text('.tp-lines')).toContain(education[0].institution);
        expect(text('.tp-run.active')).toBe('whoami');
    });

    it('answers every command that help lists', () => {
        run('help');
        const names = [...document.querySelectorAll('.tp-lines .tp-command ~ .tp-command ~ .tp-line .tp-label')]
            .map(label => label.textContent);
        expect(names).toEqual(['whoami', 'about', 'experience', 'work', 'skills', 'patch', 'references', 'contact', 'help', 'clear']);

        names.filter(name => name !== 'clear').forEach(name => {
            run('clear');
            run(name);
            expect(document.querySelectorAll('.tp-line').length).toBeGreaterThan(0);
            expect(text('.tp-lines')).not.toContain('command not found');
        });
    });

    it('ignores case and spaces, and clears the screen', () => {
        run('  Work ');
        expect(text('.tp-lines')).toContain('PHP n8n Client');
        expect(text('.tp-run.active')).toBe('work');
        run('clear');
        expect(text('.tp-lines')).toBe('');
    });

    it('prints unknown input as text and points to help', () => {
        run('<img src=x>');
        expect(document.querySelector('.tp-lines img')).toBeNull();
        expect(text('.tp-lines')).toContain('<img src=x>: command not found. Type help');
        run('constructor');
        expect(text('.tp-lines')).toContain('constructor: command not found');
    });

    it('prints a single year for a job that started and ended in the same one', () => {
        run('clear');
        run('experience');
        const joshops = [...document.querySelectorAll('.tp-line')].find(line => line.textContent.includes('Joshops'));
        expect(joshops?.querySelector('.tp-label')?.textContent).toBe('2026');
    });

    it('keeps the references closed until the command runs', () => {
        const section = document.querySelector<HTMLElement>('#references')!;
        expect(section.hidden).toBe(true);
        expect(text('.tp-lines')).toContain(`${recommendations.length} people I worked with wrote about me`);

        run('references');
        expect(section.hidden).toBe(false);
        expect(text('.tp-lines')).toContain('references, right below');
    });

    it('links the references to the LinkedIn recommendations', () => {
        const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('#references a'), a => a.href);
        expect(links).toContain('https://www.linkedin.com/in/saedyousef/details/recommendations/');
    });

    it('runs a command that is mentioned in the text', () => {
        document.querySelector<HTMLButtonElement>('.text-button')!.click();
        expect(document.querySelector<HTMLElement>('#references')?.hidden).toBe(false);
    });

    it('replays the patch with the numbers from the profile', () => {
        run('clear');
        run('patch');
        const { apps, minutes } = profile.patch;
        const states = [...document.querySelectorAll('.tp-progress-state')].map(state => state.textContent);
        expect(states).toEqual(Array.from({ length: apps }, () => 'patched'));
        expect(text('.tp-lines')).toContain(`${minutes}:00`);
        expect(text('.tp-lines')).toContain(`${apps} apps patched and in production, ${minutes} minutes after the release.`);

        const claim = portfolio.experiences.find(({ company }) => company === 'Awardit DACH')!.description;
        expect(claim).toContain(`within ${minutes} minutes`);
    });

    it('answers the commands that developers try', () => {
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        run('sudo hire saed');
        expect(click).toHaveBeenCalledOnce();
        expect(text('.tp-lines')).toContain(`Permission granted. Opening your mail app. If nothing happens, write to ${profile.contact.email}.`);

        ['sudo su', 'rm -rf /', 'vim', 'exit'].forEach(run);
        expect(click).toHaveBeenCalledOnce();
        expect(text('.tp-lines')).toContain('You are not root here');
        expect(text('.tp-lines')).toContain('Nice try');
        expect(text('.tp-lines')).not.toContain('command not found');

        run('help');
        expect(text('.tp-lines')).not.toContain('emacs');
    });

    it('runs commands from the buttons', () => {
        [...document.querySelectorAll<HTMLButtonElement>('.tp-run')].find(button => button.textContent === 'contact')!.click();
        expect(text('.tp-lines')).toContain('github.com/saedyousef');
    });

    it('says that it is interactive and offers every command', () => {
        expect(text('.tp-lines')).toContain('This is an interactive shell');
        expect([...document.querySelectorAll('.tp-run')].map(button => button.textContent))
            .toEqual(['whoami', 'about', 'experience', 'work', 'skills', 'patch', 'references', 'contact', 'help']);
    });

    it('supports the shortcuts it shows', () => {
        const slash = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
        document.body.dispatchEvent(slash);
        expect(document.activeElement).toBe(commandInput());
        expect(slash.defaultPrevented).toBe(true);

        const typed = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
        commandInput().dispatchEvent(typed);
        expect(typed.defaultPrevented).toBe(false);

        commandInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'l', ctrlKey: true, cancelable: true }));
        expect(text('.tp-lines')).toBe('');

        press('Escape');
        expect(document.activeElement).not.toBe(commandInput());
    });

    it('recalls earlier commands with the arrow keys', () => {
        run('skills');
        run('work');
        press('ArrowUp');
        press('ArrowUp');
        expect(commandInput().value).toBe('skills');
        press('ArrowDown');
        press('ArrowDown');
        expect(commandInput().value).toBe('');
    });

    it('completes with Tab without trapping keyboard users', () => {
        commandInput().value = 'exp';
        expect(press('Tab').defaultPrevented).toBe(true);
        expect(commandInput().value).toBe('experience');
        expect(press('Tab').defaultPrevented).toBe(false);
        commandInput().value = '';
        expect(press('Tab').defaultPrevented).toBe(false);
    });
});
