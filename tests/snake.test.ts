import { describe, expect, it } from 'vitest';
import { portfolio } from '../src/data';
import { planSnake } from '../src/snake/plan';
import { createGame } from '../src/snake/rules';

describe('snake', () => {
    const weeks = portfolio.github.weeks.map(week => {
        const counts = new Array<number>(7).fill(0);
        week.contributionDays.forEach(day => { counts[new Date(`${day.date}T00:00:00Z`).getUTCDay()] = day.contributionCount; });
        return counts;
    });

    /** A repeatable set of calendars, from nearly empty to completely full. */
    const calendars = Array.from({ length: 12 }, (_, index) => {
        let seed = index + 1;
        const random = (): number => (seed = seed * 48271 % 2147483647) / 2147483647;
        return Array.from({ length: 53 }, () => Array.from({ length: 7 }, () => random() < index / 11 ? Math.ceil(random() * 20) : 0));
    });

    it('eats every contribution without jumping', () => {
        [weeks, ...calendars, [[1, 0, 0, 0, 0, 0, 2]]].forEach(counts => {
            const { path } = planSnake(counts);
            const visited = new Set(path.map(cell => cell.join()));
            counts.forEach((week, column) => week.forEach((count, row) => {
                expect(count === 0 || visited.has(`${column},${row}`)).toBe(true);
            }));
            path.slice(1).forEach(([column, row], index) => {
                expect(Math.abs(column - path[index][0]) + Math.abs(row - path[index][1])).toBe(1);
            });
        });
    });

    it('grows, and does not run into itself', () => {
        // Fixed calendars only: the real one changes with every deploy.
        calendars.slice(1).forEach(counts => {
            const { path, lengths } = planSnake(counts);
            expect(lengths.at(-1)).toBeGreaterThan(lengths[0] * 5);
            const crossings = path.filter((cell, step) => path
                .slice(Math.max(0, step - Math.floor(lengths[step]) + 1), step)
                .some(part => part.join() === cell.join()));
            expect(crossings).toHaveLength(0);
        });
    });
});

describe('snake game', () => {
    const field = (columns: number, value: (column: number, row: number) => number): number[][] =>
        Array.from({ length: columns }, (_, column) => Array.from({ length: 7 }, (_, row) => value(column, row)));

    it('comes back on the other side', () => {
        const game = createGame(field(6, () => 0).map((week, column) => column === 0 ? [9, ...week.slice(1)] : week));
        expect(game.body).toEqual(['3,3', '2,3', '1,3', '0,3']);
        [1, 2, 3].forEach(() => game.step());
        expect(game.body[0]).toBe('0,3');
        game.turn('up');
        [1, 2, 3].forEach(() => game.step());
        expect(game.body[0]).toBe('0,0');
        expect(game.state).toBe('full');
    });

    it('cannot turn back, and keeps two quick turns', () => {
        const game = createGame(field(10, (column, row) => column === 9 && row === 0 ? 1 : 0));
        game.turn('left');
        game.step();
        expect(game.body[0]).toBe('4,3');
        game.turn('up');
        game.turn('left');
        game.turn('down');
        [1, 2, 3].forEach(() => game.step());
        expect(game.body[0]).toBe('2,2');
        expect(game.state).toBe('playing');
    });

    it('grows with what it eats, and ends when it bites itself', () => {
        const game = createGame(field(20, column => column >= 4 ? 5 : 0));
        for (let index = 0; index < 8; index++) {
            game.step();
        }
        expect(game.eaten).toBe(40);
        expect(game.body.length).toBeGreaterThan(4);
        (['down', 'left', 'up'] as const).forEach(direction => {
            game.turn(direction);
            game.step();
        });
        expect(game.state).toBe('bitten');
        const { eaten } = game;
        game.step();
        expect(game.eaten).toBe(eaten);
    });
});
