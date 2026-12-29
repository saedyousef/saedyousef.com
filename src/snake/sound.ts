const STORAGE_KEY = 'snake-sound';
const VOLUME = 0.05;

/** A scale without half tones, so that whatever the snake eats in a row sounds like a melody. */
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

type Tone = [frequency: number, seconds: number];

const TUNES = {
    lost: [[392, 0.12], [311, 0.12], [196, 0.3]],
    best: [[659, 0.09], [784, 0.09], [1047, 0.25]],
    full: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.2], [784, 0.1], [1047, 0.4]]
} satisfies Record<string, Tone[]>;

let context: AudioContext | undefined;
let enabled = false;

try {
    enabled = localStorage.getItem(STORAGE_KEY) === 'on';
} catch {
    // Without storage it is off on every visit.
}

/** Browsers only allow sound after a click or a key, so this has to be called from one. */
function wake(): void {
    if (enabled && typeof AudioContext === 'function') {
        context ??= new AudioContext();
        void context.resume();
    }
}

function play(tones: Tone[]): void {
    if (!enabled || !context) {
        return;
    }

    let start = context.currentTime;
    for (const [frequency, seconds] of tones) {
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.type = 'square';
        tone.frequency.value = frequency;
        // Fades out, because a tone that is cut off clicks.
        volume.gain.setValueAtTime(VOLUME, start);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
        tone.connect(volume).connect(context.destination);
        tone.start(start);
        tone.stop(start + seconds);
        start += seconds;
    }
}

export const sound = {
    get enabled(): boolean { return enabled; },
    wake,
    toggle(): void {
        enabled = !enabled;
        try {
            localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
        } catch {
            // Then it only counts for this visit.
        }
        wake();
        play([[NOTES[4], 0.06]]);
    },
    /** The more there was to eat, the higher the tone. `share` is 1 for the best day. */
    eat(share: number): void {
        play([[NOTES[Math.round(Math.sqrt(Math.min(share, 1)) * (NOTES.length - 1))], 0.06]]);
    },
    tune(name: keyof typeof TUNES): void {
        play(TUNES[name]);
    }
};
