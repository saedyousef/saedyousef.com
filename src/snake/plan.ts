/** The calendar has one row per weekday. */
export const ROWS = 7;

const START_LENGTH = 4;
const GROWTH = 36;
const MAX_DETOURS = 40;

export type Cell = [column: number, row: number];

export interface SnakePlan {
    /** Every cell the head visits. It enters from the left and leaves on the right. */
    path: Cell[];
    /** How long the snake is at each step of the path. */
    lengths: number[];
}

/** Finds a way that eats every cell with contributions; `counts` holds one column per week. */
export function planSnake(counts: number[][]): SnakePlan {
    const columns = counts.length;
    const total = counts.flat().reduce((sum, count) => sum + count, 0);
    const food = new Set<number>();
    const path: Cell[] = [];
    const lengths: number[] = [];
    let eaten = 0;

    counts.forEach((week, column) => week.forEach((count, row) => {
        if (count > 0) {
            food.add(column * ROWS + row);
        }
    }));

    /** The step at which each cell was last visited. */
    const visited = new Array<number>(columns * ROWS).fill(-Infinity);

    const visit = (column: number, row: number): void => {
        path.push([column, row]);
        const key = column * ROWS + row;
        if (column >= 0 && column < columns) {
            visited[key] = path.length - 1;
            if (food.delete(key)) {
                eaten += counts[column][row];
            }
        }
        lengths.push(START_LENGTH + GROWTH * (total ? eaten / total : 0));
    };

    /** All cells the head can reach, with the cell it comes from; a body cell is free once the tail has left it. */
    const explore = (from: number, body: number[], step: number, length: number): Map<number, number> => {
        const cameFrom = new Map([[from, -1]]);
        let edge = [from];
        for (let time = step + 1; edge.length; time++) {
            const next: number[] = [];
            for (const key of edge) {
                const row = key % ROWS;
                const neighbours = [key + ROWS, key - ROWS, row > 0 ? key - 1 : -1, row < ROWS - 1 ? key + 1 : -1];
                for (const neighbour of neighbours) {
                    const inside = neighbour >= 0 && neighbour < columns * ROWS;
                    if (inside && !cameFrom.has(neighbour) && body[neighbour] < time - length) {
                        cameFrom.set(neighbour, key);
                        next.push(neighbour);
                    }
                }
            }
            edge = next;
        }
        return cameFrom;
    };

    const routeTo = (target: number, cameFrom: Map<number, number>): number[] => {
        const route: number[] = [];
        for (let key = target; cameFrom.get(key) !== -1; key = cameFrom.get(key)!) {
            route.unshift(key);
        }
        return route;
    };

    /** The shortest route to one of the targets that does not lead into a dead end. */
    const choose = (targets: number[], body: number[], careful = true): number[] | null => {
        const step = path.length - 1;
        const [column, row] = path[step];
        const length = Math.ceil(lengths[step]) + 2;
        const cameFrom = explore(column * ROWS + row, body, step, length);
        const routes = targets
            .filter(target => target !== column * ROWS + row && cameFrom.has(target))
            .map(target => routeTo(target, cameFrom))
            .sort((a, b) => a.length - b.length);

        return routes.find(route => {
            if (!careful) {
                return true;
            }
            const after = body.slice();
            route.forEach((key, index) => { after[key] = step + 1 + index; });
            return explore(route[route.length - 1], after, step + route.length, length).size > length * 3;
        }) ?? null;
    };

    const follow = (route: number[]): void => route.forEach(key => visit(Math.floor(key / ROWS), key % ROWS));
    const nothing = new Array<number>(columns * ROWS).fill(-Infinity);
    const lastColumn = Array.from({ length: ROWS }, (_, row) => (columns - 1) * ROWS + row);
    const everywhere = visited.map((_, key) => key);
    const middle = Math.floor(ROWS / 2);

    for (let column = -START_LENGTH - 1; column <= 0; column++) {
        visit(column, middle);
    }
    let detours = 0;
    while (food.size) {
        const targets = Array.from(food);
        let route = choose(targets, visited);
        if (route) {
            detours = 0;
        } else if (detours++ < MAX_DETOURS) {
            // No safe way to food right now: move on a little, until the tail has made room.
            route = choose(everywhere, visited);
        }
        // Only when it has locked itself in may it cross its own body.
        follow(route ?? choose(targets, nothing, false) ?? []);
    }

    if (path[path.length - 1][0] < columns - 1) {
        follow(choose(lastColumn, visited, false) ?? choose(lastColumn, nothing, false) ?? []);
    }
    const exitRow = path[path.length - 1][1];
    const exitLength = Math.ceil(lengths[lengths.length - 1]) + 1;
    for (let index = 0; index <= exitLength; index++) {
        visit(columns + index, exitRow);
    }

    return { path, lengths };
}
