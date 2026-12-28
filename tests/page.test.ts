import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { portfolio } from '../src/data';
import { openPage, text } from './helpers';

const { profile, experiences, recommendations, projects, skills, github } = portfolio;

describe('page', () => {
    it('renders every section from the data', () => {
        openPage();

        expect(document.title).toBe('Saed Yousef, Lead Developer');
        expect(text('h1')).toBe(profile.name);
        expect(text('.intro')).toBe(profile.subtitle);
        expect(document.querySelectorAll('#experience .row')).toHaveLength(experiences.length);
        const quotes = [...document.querySelectorAll('blockquote')].map(quote => quote.textContent);
        expect(quotes).toEqual(recommendations.map(({ quote }) => `“${quote}”`));
        recommendations.forEach(({ name }) => expect(text('#references')).toContain(name));
        expect(document.querySelectorAll('#work .project')).toHaveLength(projects.length);
        expect(document.querySelectorAll('#skills .row')).toHaveLength(Object.keys(skills.skills).length);
        expect(text('#contact')).toContain(profile.contact.email);
        expect(document.body.classList.contains('loading')).toBe(false);
    });

    it('links contact details, projects and companies that have a website', () => {
        openPage();

        const hrefs = [...document.querySelectorAll('main a')].map(item => item.getAttribute('href'));
        expect(hrefs).toEqual(expect.arrayContaining([
            `mailto:${profile.contact.email}`,
            profile.contact.github,
            profile.contact.linkedin,
            ...projects.flatMap(project => project.links.map(item => item.href)),
            ...experiences.flatMap(experience => experience.url ?? [])
        ]));
        hrefs.forEach(href => expect(href).toBeTruthy());
    });

    it('highlights results and current jobs', () => {
        openPage();

        const results = [...document.querySelectorAll('#experience strong')].map(result => result.textContent);
        expect(results).toContain('from about 27 minutes to 7');
        expect(text('#experience')).not.toContain('**');
        expect(document.querySelectorAll('.now')).toHaveLength(experiences.filter(({ end }) => end === 'Present').length);
    });

    it('shows the StandWithPalestine badge first, and every image that a project lists', () => {
        openPage();

        const badge = document.querySelector('#home > :first-child')!;
        expect(badge.getAttribute('href')).toBe('https://github.com/saedyousef/StandWithPalestine');
        const files = [...document.querySelectorAll('main img')].map(image => {
            expect(image.getAttribute('alt')).toBeTruthy();
            return image.getAttribute('src')!.replace(/^\.?\//, 'public/');
        });
        expect(files).toHaveLength(1 + projects.flatMap(project => project.images ?? []).length);
        files.forEach(file => expect(existsSync(file)).toBe(true));
    });

    it('draws one cell per day', () => {
        openPage();

        const days = github.weeks.flatMap(week => week.contributionDays);
        expect(document.querySelectorAll('.day')).toHaveLength(days.length);
        expect(text('#activity')).toContain(github.totalContributions.toLocaleString('en'));
    });

    it('hides the activity section when there is no GitHub calendar', () => {
        openPage({ github: { totalContributions: 0, weeks: [] } });

        expect(document.querySelector<HTMLElement>('#activity')?.hidden).toBe(true);
        expect(text('#experience')).toContain('Awardit DACH');
    });

    it('opens the references when the address asks for them', () => {
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        location.hash = '#references';
        openPage();
        location.hash = '';

        expect(document.querySelector<HTMLElement>('#references')?.hidden).toBe(false);
        expect(scroll).toHaveBeenCalledOnce();
    });
});
