import type { ContributionDay, GitHubContributionCalendar } from '../types';
import { svg } from '../utils/dom';

/** One row per weekday. */
export const ROWS = 7;
export const CELL = 8;
export const PITCH = 11;

/** One list per week with a place for each weekday; the first and the last week can have gaps. */
export function daysByWeek(github: GitHubContributionCalendar): Array<Array<ContributionDay | undefined>> {
    return github.weeks.map(week => {
        const days = new Array<ContributionDay | undefined>(ROWS).fill(undefined);
        week.contributionDays.forEach(day => { days[new Date(`${day.date}T00:00:00Z`).getUTCDay()] = day; });
        return days;
    });
}

export function drawCalendar(columns: number, attributes: Record<string, string>): SVGSVGElement {
    const gap = PITCH - CELL;
    return svg('svg', { class: 'calendar', viewBox: `0 0 ${columns * PITCH - gap} ${ROWS * PITCH - gap}`, ...attributes });
}

export function drawDay(column: number, row: number, day?: ContributionDay): SVGRectElement {
    return svg('rect', {
        class: 'day', x: column * PITCH, y: row * PITCH, width: CELL, height: CELL, rx: 1.5, 'data-level': day?.contributionLevel ?? 'NONE'
    });
}
