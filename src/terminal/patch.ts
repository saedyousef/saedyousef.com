import { el, prefersStill } from '../utils/dom';
import type { Print } from './commands';

const DURATION = 5000;

/** When each app starts and is done, as a part of the whole time. The last one ends exactly at the end. */
function schedule(index: number, apps: number): [start: number, end: number] {
    const start = 0.04 + 0.4 * index / apps;
    return [start, index === apps - 1 ? 1 : start + 0.36 + 0.07 * (index * 2 % 3)];
}

function clockTime(minutes: number): string {
    const seconds = Math.round(minutes * 60);
    return [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
}

/** Replays how a security patch gets to every app, with the minutes running as fast as seconds. */
export function playPatch({ apps, minutes }: { apps: number; minutes: number }, print: Print): Promise<void> | void {
    const clock = el('span', 'tp-strong');
    const bars = Array.from({ length: apps }, () => ({ fill: el('span', 'tp-progress-fill'), state: el('span', 'tp-progress-state') }));
    const result = (): void => {
        print(['', el('span', 'tp-strong', `${apps} apps patched and in production, ${minutes} minutes after the release.`)]);
    };

    print(
        ['', 'A vendor releases a security patch. This is what happens next, sped up.'],
        ['clock', clock],
        ...bars.map(({ fill, state }, index): [string, Node] => [
            `app ${index + 1}`,
            el('span', 'tp-progress', el('span', 'tp-progress-track', fill), state)
        ])
    ).slice(1).forEach(line => line.setAttribute('aria-hidden', 'true'));

    const draw = (time: number): void => {
        clock.textContent = clockTime(time * minutes);
        bars.forEach(({ fill, state }, index) => {
            const [start, end] = schedule(index, apps);
            const part = Math.min(Math.max((time - start) / (end - start), 0), 1);
            const percent = Math.floor(part * 100);
            fill.style.width = `${percent}%`;
            fill.classList.toggle('done', part === 1);
            state.textContent = part === 1 ? 'patched' : part > 0 ? `${percent}%` : 'waiting';
        });
    };

    if (prefersStill()) {
        draw(1);
        result();
        return;
    }

    draw(0);
    return new Promise(resolve => {
        let begin = 0;
        const tick = (now: number): void => {
            begin ||= now;
            const time = Math.min((now - begin) / DURATION, 1);
            draw(time);
            if (time < 1) {
                requestAnimationFrame(tick);
            } else {
                result();
                resolve();
            }
        };
        requestAnimationFrame(tick);
    });
}
