import type { PortfolioData } from '../types';
import { el, prefersStill, svg } from '../utils/dom';
import { createSpinner, pause, printLineByLine, resize, scrollTo, TIMING } from './animation';
import { createCommands, renderRow, whoami, type Print } from './commands';
import { createSecrets } from './secrets';

const WELCOME = 'This is an interactive shell. Type a command, or pick one below.';

const SHORTCUTS = [['/', 'type'], ['Tab', 'complete'], ['↑', 'history']];

/** A hand-drawn arrow with a loop, from the words to the button on their left. */
function createHint(): HTMLElement {
    const arrow = svg(
        'svg', { viewBox: '0 0 104 52', width: 104, height: 52 },
        svg('path', { class: 'tp-hint-line', pathLength: 1, d: 'M100 12C84 2 62 6 55 22C49 37 63 46 70 36C77 25 60 16 42 21C27 25 16 30 6 35' }),
        svg('path', { class: 'tp-hint-head', pathLength: 1, d: 'M15 23L5 35.5L20 39' })
    );
    const hint = el('span', 'tp-hint', arrow, el('span', 'tp-hint-text', 'click me'));
    // Only for the eye: the button says the same to a screen reader.
    hint.setAttribute('aria-hidden', 'true');
    return hint;
}

function prompt(): HTMLElement {
    return el('span', 'tp-prompt', '$ ');
}

function promptLine(command: string): HTMLElement {
    return el('div', 'tp-command', prompt(), command);
}

export interface Shell {
    /** Goes to the shell, starts it if nobody has yet, and types a command into it. */
    open: (command: string) => Promise<void>;
}

export function renderTerminal(container: HTMLElement, data: PortfolioData, references: HTMLElement | null): Shell {
    const secrets = createSecrets(data.profile.contact.email);
    const commands = createCommands(data, references, secrets);
    const names = [...Object.keys(commands), 'clear'];
    const history: string[] = [];
    let historyIndex = 0;
    let busy = false;
    let stopCurrent: (() => void) | undefined;

    const lines = el('div', 'tp-lines');
    lines.setAttribute('role', 'log');

    const input = el('input', 'tp-input');
    input.type = 'text';
    input.placeholder = 'type a command';
    input.autocomplete = 'off';
    input.autocapitalize = 'none';
    input.spellcheck = false;
    input.enterKeyHint = 'go';
    input.setAttribute('aria-label', 'Terminal command');

    const form = el('form', 'tp-form', prompt(), el('span', 'tp-cursor'), input);
    const screen = el('div', 'tp-screen', lines, form);

    const buttons = Object.keys(commands).filter(name => commands[name].button).map(name => {
        const button = el('button', 'tp-run', name);
        button.type = 'button';
        button.addEventListener('click', () => execute(name));
        return button;
    });

    function markCurrent(name: string): void {
        buttons.forEach(button => button.classList.toggle('active', button.textContent === name));
    }

    function clear(): void {
        stopCurrent?.();
        stopCurrent = undefined;
        resize(screen, () => {
            lines.replaceChildren();
            form.style.marginBottom = '';
            screen.classList.add('cleared');
        });
        markCurrent('');
    }

    /** Leaves enough room below the prompt that the latest command can sit at the top. */
    function showFrom(line: HTMLElement): void {
        const used = form.offsetTop + form.offsetHeight - line.offsetTop;
        form.style.marginBottom = `${Math.max(screen.clientHeight - used, 0)}px`;
        screen.scrollTop = line.offsetTop;
    }

    function execute(raw: string): void {
        if (busy) {
            return;
        }
        stopCurrent?.();
        stopCurrent = undefined;

        const name = raw.trim().toLowerCase();

        if (name) {
            history.push(name);
        }
        historyIndex = history.length;
        input.value = '';

        if (name === 'clear') {
            clear();
            return;
        }

        markCurrent(name);
        resize(screen, () => screen.classList.remove('cleared'));

        const echo = promptLine(raw.trim());
        const print: Print = (...rows) => {
            const printed = rows.map(renderRow);
            lines.append(...printed);
            showFrom(echo);
            return printed;
        };
        lines.append(echo);

        if (Object.keys(commands).includes(name)) {
            const output = commands[name].run(print);
            if (output instanceof Promise) {
                void waitFor(output, echo);
                return;
            }
            if (typeof output === 'function') {
                stopCurrent = output;
            } else if (output) {
                printLineByLine(print(...output), form);
            }
        } else if (name && !secrets.answer(name, print)) {
            print(['', `${name}: command not found. Type help to see what works.`]);
        }

        showFrom(echo);
    }

    /** Takes the prompt away until the command is done. */
    async function waitFor(command: Promise<void>, echo: HTMLElement): Promise<void> {
        const typing = document.activeElement === input;
        busy = true;
        form.classList.add('tp-pending');
        await command;
        form.classList.remove('tp-pending');
        busy = false;
        if (typing) {
            input.focus({ preventScroll: true });
        }
        showFrom(echo);
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        execute(input.value);
    });

    input.addEventListener('keydown', event => {
        if (event.key === 'l' && event.ctrlKey) {
            event.preventDefault();
            clear();
        } else if (event.key === 'Escape') {
            input.blur();
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            historyIndex = Math.min(Math.max(historyIndex + (event.key === 'ArrowUp' ? -1 : 1), 0), history.length);
            input.value = history[historyIndex] ?? '';
        } else if (event.key === 'Tab' && !event.shiftKey && input.value) {
            const match = names.find(name => name.startsWith(input.value.toLowerCase()) && name !== input.value);
            if (match) {
                event.preventDefault();
                input.value = match;
            }
        }
    });

    screen.addEventListener('click', event => {
        const run = (event.target as Element).closest<HTMLElement>('[data-run]')?.dataset.run;
        if (run) {
            execute(run);
            return;
        }

        const selecting = !getSelection()?.isCollapsed;
        if (!selecting && !(event.target as Element).closest('a, .tp-game')) {
            input.focus({ preventScroll: true });
        }
    });

    document.addEventListener('keydown', event => {
        const typing = (event.target as Element).closest?.('input, textarea');
        if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            if (shell.hidden) {
                void start();
            } else {
                input.focus();
            }
        }
    });

    lines.append(
        el('div', 'tp-welcome', WELCOME),
        promptLine('whoami'),
        ...whoami(data).map(renderRow)
    );

    const bar = el(
        'div', 'tp-bar',
        el('div', 'tp-commands', ...buttons),
        el('div', 'tp-keys', ...SHORTCUTS.map(([key, action]) => el('span', '', el('kbd', '', key), ` ${action}`)))
    );
    const shell = el('div', 'tp-shell', screen, bar);
    shell.hidden = true;
    screen.tabIndex = -1;

    const startButton = el('button', 'tp-start', 'whoami?');
    startButton.type = 'button';
    startButton.addEventListener('click', () => void start());
    const hint = createHint();
    hint.addEventListener('click', () => void start());

    let started: Promise<void> | undefined;

    function start(): Promise<void> {
        started ??= openShell();
        return started;
    }

    async function openShell(): Promise<void> {
        hint.remove();

        if (prefersStill()) {
            shell.hidden = false;
        } else {
            await playStart();
        }
        startButton.remove();

        // Focusing the input on a phone would open the keyboard over the text.
        const target = window.matchMedia?.('(pointer: coarse)').matches ? screen : input;
        target.focus({ preventScroll: true });
    }

    /**
     * The button stretches into the shortcut bar and slides down to open the screen. Its spinner moves
     * into the screen, goes down line by line, and ends as the cursor.
     */
    async function playStart(): Promise<void> {
        const spin = createSpinner();
        const spinner = spin.element;
        spinner.classList.add('tp-spinner');
        const steps = [...Array.from(lines.children), form] as HTMLElement[];

        function moveSpinner(target: HTMLElement): void {
            const from = container.getBoundingClientRect();
            const to = target.getBoundingClientRect();
            const firstLine = Math.min(to.height, parseFloat(getComputedStyle(target).lineHeight) || to.height);
            const top = to.top - from.top + (firstLine - spinner.offsetHeight) / 2;
            spinner.style.transform = `translate(${to.left - from.left}px, ${top}px)`;
        }

        startButton.textContent = 'starting shell';
        startButton.classList.add('starting');
        container.append(spinner);
        spinner.style.transform = `translate(1rem, ${(startButton.offsetHeight - spinner.offsetHeight) / 2}px)`;
        await pause(900);

        const buttonWidth = startButton.offsetWidth;
        steps.forEach(step => step.classList.add('tp-pending'));
        bar.classList.add('loading');
        bar.inert = true;
        startButton.remove();
        shell.hidden = false;
        spinner.classList.add('moving');
        moveSpinner(steps[0]);

        bar.animate([
            { clipPath: `inset(0 ${bar.offsetWidth - buttonWidth}px 0 0 round 0.375rem)` },
            { clipPath: 'inset(0 0 0 0 round 0.375rem)' }
        ], TIMING);
        await screen.animate([
            { height: '0', marginBottom: '-1rem', overflow: 'hidden' },
            { height: `${screen.offsetHeight}px`, marginBottom: '0', overflow: 'hidden' }
        ], TIMING).finished;

        // Each line shows once the spinner has left it, so the two never overlap.
        for (let index = 1; index < steps.length; index++) {
            await pause(70);
            moveSpinner(steps[index]);
            await pause(120);
            steps[index - 1].classList.remove('tp-pending');
        }

        await pause(250);
        spin.stop();
        form.classList.remove('tp-pending');
        bar.classList.remove('loading');
        bar.inert = false;
    }

    container.replaceChildren(startButton, hint, shell);

    let opening = false;

    return {
        async open(command) {
            if (opening) {
                return;
            }
            opening = true;

            if (prefersStill()) {
                container.scrollIntoView({ block: 'start' });
                await start();
            } else {
                await scrollTo(container);
                await start();
                if (!busy) {
                    // Typed out, so that it is clear how to get here the next time.
                    for (let length = 1; length <= command.length; length++) {
                        input.value = command.slice(0, length);
                        await pause(80);
                    }
                    await pause(250);
                }
            }

            execute(command);
            opening = false;
        }
    };
}
