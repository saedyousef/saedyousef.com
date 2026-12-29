const START_LENGTH = 4;
const GROWTH = 60;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type State = 'playing' | 'bitten' | 'full';

const MOVES: Record<Direction, [x: number, y: number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export interface Game {
    /** Cells as "column,row", the head first. */
    readonly body: string[];
    readonly eaten: number;
    readonly total: number;
    readonly state: State;
    /** Remembers up to two turns, so that quick ones do not get lost. */
    turn(direction: Direction): void;
    /** Moves the snake by one cell. It leaves on one side and comes back on the other. */
    step(): void;
}

/** The rules of the game; `counts` holds one column per week. It knows nothing about the page. */
export function createGame(counts: number[][]): Game {
    const columns = counts.length;
    const rows = counts[0].length;
    const food = counts.map(week => week.slice());
    const total = counts.flat().reduce((sum, count) => sum + count, 0);
    const middle = Math.floor(rows / 2);
    const body = Array.from({ length: Math.min(START_LENGTH, columns) }, (_, index): [number, number] => [index, middle]).reverse();
    const turns: Direction[] = [];
    let direction: Direction = 'right';
    let eaten = 0;
    let state: State = 'playing';

    return {
        get body() { return body.map(cell => cell.join()); },
        get eaten() { return eaten; },
        get total() { return total; },
        get state() { return state; },
        turn(next) {
            const [x, y] = MOVES[turns.at(-1) ?? direction];
            const [nextX, nextY] = MOVES[next];
            // Only turns to the side count: straight on changes nothing, and it cannot turn back into itself.
            if (turns.length < 2 && x * nextX + y * nextY === 0) {
                turns.push(next);
            }
        },
        step() {
            if (state !== 'playing') {
                return;
            }

            direction = turns.shift() ?? direction;
            const [x, y] = MOVES[direction];
            const head: [number, number] = [(body[0][0] + x + columns) % columns, (body[0][1] + y + rows) % rows];

            const [column, row] = head;
            eaten += food[column][row];
            food[column][row] = 0;
            if (body.length >= START_LENGTH + Math.floor(GROWTH * eaten / (total || 1))) {
                body.pop();
            }

            if (body.some(cell => cell[0] === column && cell[1] === row)) {
                state = 'bitten';
                return;
            }
            body.unshift(head);
            if (eaten === total) {
                state = 'full';
            }
        }
    };
}
