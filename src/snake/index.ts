import type { ContributionDay, GitHubContributionCalendar } from '../types';
import { el, prefersStill } from '../utils/dom';
import { planSnake, ROWS, type Cell } from './plan';

const CELL = 8;
const PITCH = 11;
const CELLS_PER_SECOND = 13;
const REFILL_SECONDS = 1.6;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
    return element;
}

function weekday(day: ContributionDay): number {
    return new Date(`${day.date}T00:00:00Z`).getUTCDay();
}

/** The contribution calendar, with a snake that eats it and grows. */
export function renderSnake(github: GitHubContributionCalendar, describe: (day: ContributionDay) => string, label: string): HTMLElement {
    const columns = github.weeks.length;
    const counts = github.weeks.map(() => new Array<number>(ROWS).fill(0));
    const cells = new Map<string, SVGRectElement>();
    const picture = svg('svg', {
        class: 'calendar',
        viewBox: `0 0 ${columns * PITCH - (PITCH - CELL)} ${ROWS * PITCH - (PITCH - CELL)}`,
        role: 'img',
        'aria-label': label
    });

    github.weeks.forEach((week, column) => week.contributionDays.forEach(day => {
        const row = weekday(day);
        const cell = svg('rect', {
            class: 'day', x: column * PITCH, y: row * PITCH, width: CELL, height: CELL, rx: 1.5, 'data-level': day.contributionLevel
        });
        const title = svg('title', {});
        title.textContent = describe(day);
        cell.append(title);
        counts[column][row] = day.contributionCount;
        cells.set(`${column},${row}`, cell);
        picture.append(cell);
    }));

    const body = svg('polyline', { class: 'snake', 'stroke-width': CELL });
    const eyes = [0, 1].map(() => svg('circle', { class: 'snake-eye', r: 1.1, cx: -CELL, cy: 0 }));
    picture.append(body, ...eyes);

    const total = github.totalContributions.toLocaleString('en');
    const score = el('span');
    const toggle = el('button', 'text-button', 'start');
    toggle.type = 'button';

    let path: Cell[] = [];
    let lengths: number[] = [];
    let position = 0;
    let step = -1;
    let eaten = 0;
    let refill = 0;
    let lastFrame = 0;
    let request = 0;
    let visible = false;
    let wanted = !prefersStill();

    const at = (time: number): Cell => {
        const index = Math.max(0, Math.min(path.length - 2, Math.floor(time)));
        const part = Math.max(0, Math.min(1, time - index));
        const [from, to] = [path[index], path[index + 1]];
        return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
    };
    const centre = ([column, row]: Cell): Cell => [column * PITCH + CELL / 2, row * PITCH + CELL / 2];

    const showScore = (): void => {
        score.textContent = `${eaten.toLocaleString('en')} of ${total} eaten`;
    };

    const draw = (): void => {
        const index = Math.min(path.length - 2, Math.floor(position));
        const length = lengths[index] + (lengths[index + 1] - lengths[index]) * (position - index);
        const points = [centre(at(position))];
        for (let past = Math.ceil(position) - 1; past > position - length && past >= 0; past--) {
            points.push(centre(path[past]));
        }
        points.push(centre(at(position - length)));
        body.setAttribute('points', points.map(point => point.map(value => value.toFixed(1)).join(',')).join(' '));

        const [x, y] = points[0];
        const from = path[Math.max(0, Math.ceil(position) - 1)];
        const to = path[Math.min(path.length - 1, Math.max(1, Math.ceil(position)))];
        const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
        eyes.forEach((eye, side) => {
            const across = side ? 1.9 : -1.9;
            eye.setAttribute('cx', (x + dx * 1.2 + dy * across).toFixed(1));
            eye.setAttribute('cy', (y + dy * 1.2 + dx * across).toFixed(1));
        });
    };

    const eat = (): void => {
        while (step < Math.floor(position) && step < path.length - 1) {
            step++;
            const [column, row] = path[step];
            const cell = cells.get(`${column},${row}`);
            if (cell && counts[column][row] && !cell.classList.contains('eaten')) {
                cell.classList.add('eaten');
                eaten += counts[column][row];
                showScore();
            }
        }
    };

    /** Puts the contributions back, week by week, before the next round. */
    const restore = (seconds: number): void => {
        refill += seconds / REFILL_SECONDS;
        cells.forEach((cell, key) => {
            if (parseInt(key, 10) <= refill * columns) {
                cell.classList.remove('eaten');
            }
        });
        if (refill >= 1.4) {
            position = 0;
            step = -1;
            eaten = 0;
            refill = 0;
            showScore();
        }
    };

    const tick = (now: number): void => {
        // The first frame can be dated before the start, and a long gap means that the tab was in the background.
        const seconds = Math.max(0, Math.min(0.05, (now - lastFrame) / 1000));
        lastFrame = now;
        if (position >= path.length - 1) {
            restore(seconds);
        } else {
            position = Math.min(path.length - 1, position + seconds * CELLS_PER_SECOND);
            eat();
        }
        draw();
        request = requestAnimationFrame(tick);
    };

    const update = (): void => {
        cancelAnimationFrame(request);
        toggle.textContent = wanted ? 'pause' : 'start';
        toggle.setAttribute('aria-label', `${wanted ? 'Pause' : 'Start'} the snake`);
        if (wanted && visible) {
            // Planning takes a moment, so it waits until someone gets here.
            if (!path.length) {
                ({ path, lengths } = planSnake(counts));
            }
            lastFrame = performance.now();
            request = requestAnimationFrame(tick);
        }
    };

    toggle.addEventListener('click', () => {
        wanted = !wanted;
        update();
    });

    if (typeof IntersectionObserver === 'function') {
        new IntersectionObserver(entries => {
            visible = entries[entries.length - 1].isIntersecting;
            update();
        }, { threshold: 0.6 }).observe(picture);
    }

    showScore();
    update();

    return el('div', 'snake-game', picture as unknown as HTMLElement, el('p', 'snake-score', score, ' ', toggle));
}
