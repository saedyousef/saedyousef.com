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
    });

    it('answers every command that help lists', () => {
        run('help');
        const names = [...document.querySelectorAll('.tp-lines .tp-command ~ .tp-command ~ .tp-line .tp-label')]
            .map(label => label.textContent);
        expect(names).toEqual(['whoami', 'about', 'experience', 'work', 'skills', 'patch', 'snake', 'references', 'contact', 'help', 'clear']);

        names.filter(name => name !== 'clear').forEach(name => {
            run('clear');
            run(name);
            expect(document.querySelectorAll('.tp-line').length).toBeGreaterThan(0);
            expect(text('.tp-lines')).not.toContain('command not found');
        });
    });

    it('ignores case and spaces, and clears the screen', () => {
        const screen = document.querySelector('.tp-screen')!;
        run('  Work ');
        expect(text('.tp-lines')).toContain('PHP n8n Client');
        run(' ABOUT');
        expect(text('.tp-run.active')).toBe('about');
        run('clear');
        expect(text('.tp-lines')).toBe('');
        expect(document.querySelector('.tp-run.active')).toBeNull();
        expect(screen.classList).toContain('cleared');
        run('work');
        expect(screen.classList).not.toContain('cleared');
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

    it('answers and counts the commands that no list mentions', () => {
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        run('help');
        expect(text('.tp-lines')).toContain('0 of 5 secrets found');
        expect(text('.tp-lines')).not.toMatch(/sudo|vim|emacs/);

        run('sudo hire saed');
        expect(click).toHaveBeenCalledOnce();
        expect(text('.tp-lines')).toContain(`Permission granted. Opening your mail app. If nothing happens, write to ${profile.contact.email}.`);

        ['sudo su', 'rm -rf /', 'rm -rf /', 'vim'].forEach(run);
        expect(text('.tp-lines')).toContain('Nice try');
        expect(text('.tp-lines')).toContain('4 of 5 secrets found');
        expect(text('.tp-lines')).not.toContain('That was all of them');

        run('exit');
        expect(text('.tp-lines')).toContain('5 of 5 secrets found');
        expect(text('.tp-lines')).toContain('That was all of them');
        expect(text('.tp-lines')).not.toContain('command not found');
        expect(click).toHaveBeenCalledOnce();
    });

    it('lets visitors play the snake with the keyboard', () => {
        vi.useFakeTimers();
        const key = (name: string): void => {
            document.querySelector('.tp-game:last-of-type')!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
        };
        run('clear');
        run('snake');
        expect(document.activeElement?.className).toBe('tp-game');
        const head = (): string => document.querySelector('.day.head')!.getAttribute('x')!;
        const start = head();

        vi.advanceTimersByTime(1000);
        expect(head()).toBe(start);
        key('ArrowRight');
        vi.advanceTimersByTime(1000);
        expect(Number(head())).toBeGreaterThan(Number(start));

        key('Escape');
        const stopped = head();
        vi.advanceTimersByTime(1000);
        expect(head()).toBe(stopped);
        expect(text('.tp-lines')).toMatch(/You ate [\d,]+ of my [\d,]+ contributions/);
        expect(document.activeElement?.textContent).toBe('snake');
        vi.useRealTimers();
    });

    it('stops the game without a result when another command runs', () => {
        run('snake');
        run('contact');
        expect(text('.tp-lines')).not.toContain('You ate');
        expect(text('.tp-lines')).toContain('github.com/saedyousef');
    });

    it('opens with the game from the activity section', async () => {
        openPage();
        Element.prototype.scrollIntoView = vi.fn();
        [...document.querySelectorAll<HTMLButtonElement>('#activity button')].find(button => button.textContent === 'play it yourself')!.click();
        await vi.waitFor(() => expect(document.querySelector('.tp-game')).not.toBeNull());
        expect(document.querySelector<HTMLElement>('.tp-shell')?.hidden).toBe(false);
        expect(document.querySelector('.tp-start, .tp-hint')).toBeNull();
        profile.about.forEach(paragraph => expect(text('.tp-lines')).toContain(paragraph));
    });

    it('runs commands from the buttons and from the list in help', () => {
        [...document.querySelectorAll<HTMLButtonElement>('.tp-run')].find(button => button.textContent === 'help')!.click();
        [...document.querySelectorAll<HTMLButtonElement>('.tp-lines button')].find(button => button.textContent === 'contact')!.click();
        expect(text('.tp-lines')).toContain('github.com/saedyousef');
    });

    it('says that it is interactive and offers what the page does not show', () => {
        expect(text('.tp-lines')).toContain('This is an interactive shell');
        expect([...document.querySelectorAll('.tp-run')].map(button => button.textContent))
            .toEqual(['about', 'patch', 'snake', 'references', 'help']);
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
