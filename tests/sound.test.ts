import { beforeEach, expect, it, vi } from 'vitest';
import type { GitHubContributionCalendar } from '../src/types';

const played: number[] = [];

class FakeAudioContext {
    currentTime = 0;
    destination = {};
    resume = (): Promise<void> => Promise.resolve();
    createGain = (): object => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() });
    createOscillator = (): object => {
        const frequency = { value: 0 };
        return { frequency, connect: (node: object) => node, start: () => { played.push(frequency.value); }, stop: vi.fn() };
    };
}

/** Ten weeks; the snake starts in the middle row and first eats one day with few and then one with many contributions. */
const github = {
    totalContributions: 26,
    weeks: Array.from({ length: 10 }, (_, week) => ({
        contributionDays: Array.from({ length: 7 }, (_, day) => ({
            date: new Date(Date.UTC(2026, 0, 4 + week * 7 + day)).toISOString().slice(0, 10),
            contributionCount: day === 3 ? ({ 4: 1, 5: 20 }[week] ?? 0) : week === 9 && day === 0 ? 5 : 0,
            contributionLevel: 'NONE'
        }))
    }))
} as unknown as GitHubContributionCalendar;

async function startGame(best = 0): Promise<(key: string) => void> {
    const { createBoard } = await import('../src/snake/play');
    const { element } = createBoard(github, best, () => undefined);
    document.body.replaceChildren(element);
    return key => element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

const button = (): HTMLButtonElement => document.querySelector('.snake-score button')!;

beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    localStorage.clear();
    played.length = 0;
});

it('is silent until someone turns it on', async () => {
    const press = await startGame();
    press('ArrowRight');
    vi.advanceTimersByTime(400);
    expect(document.querySelector('.snake-score')?.textContent).toContain('21 of 26 eaten');
    expect(button().textContent).toBe('turn sound on');
    expect(played).toEqual([]);
});

it('plays a higher tone for a day with more contributions', async () => {
    const press = await startGame();
    press('m');
    expect(button().textContent).toBe('turn sound off');
    played.length = 0;
    press('ArrowRight');
    vi.advanceTimersByTime(400);
    expect(played).toHaveLength(2);
    expect(played[1]).toBeGreaterThan(played[0]);
});

it('remembers the choice for the next visit', async () => {
    await startGame();
    button().click();
    vi.resetModules();
    await startGame();
    expect(button().textContent).toBe('turn sound off');
    button().click();
    vi.resetModules();
    await startGame();
    expect(button().textContent).toBe('turn sound on');
});

it('celebrates a new best score, and says nothing when someone just stops', async () => {
    localStorage.setItem('snake-sound', 'on');
    for (const [best, tones] of [[0, 0], [50, 0], [5, 3]]) {
        const press = await startGame(best);
        press('ArrowRight');
        vi.advanceTimersByTime(400);
        played.length = 0;
        press('Escape');
        expect(played).toHaveLength(tones);
    }
    expect(played).toEqual([...played].sort((a, b) => a - b));
});
