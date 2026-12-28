import { el, prefersStill } from '../utils/dom';

/** The frames npm shows while it installs. */
const SPINNER = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

export const TIMING = { duration: 550, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' };

export const pause = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export function createSpinner(): { element: HTMLElement; stop: () => void } {
    const element = el('span', '', SPINNER[0]);
    element.setAttribute('aria-hidden', 'true');
    let frame = 0;
    const timer = setInterval(() => {
        frame = (frame + 1) % SPINNER.length;
        element.textContent = SPINNER[frame];
    }, 80);

    return {
        element,
        stop: () => {
            clearInterval(timer);
            element.remove();
        }
    };
}

/** Opens a hidden section, scrolls to it, and shows its rows one by one while the spinner sits in its title. */
export async function openSection(section: HTMLElement | null, spinner?: HTMLElement): Promise<void> {
    if (!section?.hidden) {
        return;
    }

    section.hidden = false;
    if (prefersStill()) {
        return;
    }

    const rows = Array.from(section.querySelectorAll('.row'));
    rows.forEach(row => row.classList.add('tp-pending'));
    await section.animate(
        [{ height: '0', paddingBlock: '0', overflow: 'clip' }, { height: `${section.offsetHeight}px`, overflow: 'clip' }],
        TIMING
    ).finished;

    if (spinner) {
        section.querySelector('h2')?.append(' ', spinner);
    }
    section.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    await pause(500);

    for (const row of rows) {
        await pause(170);
        row.classList.remove('tp-pending');
    }
}
