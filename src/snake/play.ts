import type { GitHubContributionCalendar } from '../types';
import { el } from '../utils/dom';
import { daysByWeek, drawCalendar, drawDay } from './calendar';
import { createGame, type Direction, type State } from './rules';
import { sound } from './sound';

const KEYS: Record<string, Direction> = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right'
};
/** Milliseconds per cell, at the start and once a third of everything is eaten. */
const SLOWEST = 90;
const FASTEST = 50;
const FASTEST_AT = 1 / 3;
const SWIPE = 18;

export interface Result {
    eaten: number;
    total: number;
    state: State;
}

/** A calendar to play on. It waits for the first turn, and `stop` ends it without a result. */
export function createBoard(
    github: GitHubContributionCalendar,
    best: number,
    onEnd: (result: Result) => void
): { element: HTMLElement; stop: () => void } {
    const weeks = daysByWeek(github);
    const counts = weeks.map(week => week.map(day => day?.contributionCount ?? 0));
    const most = Math.max(1, ...counts.flat());
    const game = createGame(counts);
    const cells = new Map(weeks.flatMap((week, column) =>
        week.map((day, row): [string, SVGRectElement] => [`${column},${row}`, drawDay(column, row, day)])));
    const picture = drawCalendar(weeks.length, { 'aria-hidden': 'true' });
    picture.append(...cells.values());

    const score = el('span');
    score.setAttribute('aria-hidden', 'true');
    const soundButton = el('button', 'text-button');
    soundButton.type = 'button';
    const labelSound = (): void => { soundButton.textContent = `turn sound ${sound.enabled ? 'off' : 'on'}`; };
    const toggleSound = (): void => {
        sound.toggle();
        labelSound();
    };
    soundButton.addEventListener('click', toggleSound);
    // The game keeps the focus, or it would pause.
    soundButton.addEventListener('mousedown', event => event.preventDefault());
    const element = el('div', 'tp-game');
    element.append(picture, el('p', 'snake-score', score, ' ', soundButton));
    element.tabIndex = 0;
    element.setAttribute('role', 'application');
    element.setAttribute('aria-label', 'Snake on the contribution calendar. Steer with the arrow keys, M turns the sound on or off, stop with Escape.');

    let timer = 0;
    let running = false;
    let over = false;

    const draw = (): void => {
        const body = game.body;
        cells.forEach((cell, key) => {
            const index = body.indexOf(key);
            cell.classList.toggle('head', index === 0);
            cell.classList.toggle('body', index > 0);
            if (index === 0) {
                cell.classList.add('eaten');
            }
        });
        score.textContent = `${game.eaten.toLocaleString('en')} of ${game.total.toLocaleString('en')} eaten${running || over ? '' : ', paused'}`;
    };

    const pause = (): void => {
        window.clearTimeout(timer);
        if (running && !over) {
            running = false;
            draw();
        }
    };

    const stop = (): void => {
        over = true;
        pause();
    };

    const end = (): void => {
        stop();
        if (game.state === 'full') {
            sound.tune('full');
        } else if (best > 0 && game.eaten > best) {
            sound.tune('best');
        } else if (game.state === 'bitten') {
            sound.tune('lost');
        }
        onEnd({ eaten: game.eaten, total: game.total, state: game.state });
    };

    const next = (): void => {
        timer = window.setTimeout(() => {
            const before = game.eaten;
            game.step();
            draw();
            if (game.eaten > before) {
                sound.eat((game.eaten - before) / most);
            }
            if (game.state === 'playing') {
                next();
            } else {
                end();
            }
        }, SLOWEST - (SLOWEST - FASTEST) * Math.min(1, game.eaten / (game.total || 1) / FASTEST_AT));
    };

    const steer = (direction: Direction): void => {
        if (over) {
            return;
        }
        game.turn(direction);
        if (!running) {
            sound.wake();
            running = true;
            draw();
            next();
        }
    };

    element.addEventListener('keydown', event => {
        const direction = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
        if (event.ctrlKey || event.metaKey || event.altKey || over) {
            return;
        }
        if (direction) {
            event.preventDefault();
            steer(direction);
        } else if (event.key.toLowerCase() === 'm' && !event.repeat) {
            toggleSound();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            end();
        }
    });
    element.addEventListener('blur', pause);

    let from: [number, number] | null = null;
    element.addEventListener('pointerdown', event => { from = [event.clientX, event.clientY]; });
    element.addEventListener('pointermove', event => {
        if (!from) {
            return;
        }
        const [x, y] = [event.clientX - from[0], event.clientY - from[1]];
        if (Math.max(Math.abs(x), Math.abs(y)) >= SWIPE) {
            steer(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
            // Without lifting the finger, the next turn starts from here.
            from = [event.clientX, event.clientY];
        }
    });
    ['pointerup', 'pointercancel'].forEach(name => element.addEventListener(name, () => {
        from = null;
        // A swipe only counts as a touch that allows sound once the finger is up.
        sound.wake();
    }));

    sound.wake();
    labelSound();
    draw();
    score.textContent = `0 of ${game.total.toLocaleString('en')} eaten`;
    return { element, stop };
}
