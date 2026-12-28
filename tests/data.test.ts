import { describe, expect, it } from 'vitest';
import { portfolio } from '../src/data';

const { site, profile, experiences, github } = portfolio;

describe('data', () => {
    it('keeps the canonical domain and contact details', () => {
        expect(site.canonicalDomain).toBe('saedyousef.com');
        expect(profile.contact.website).toBe('https://saedyousef.com');
        expect(profile.contact.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
        expect(profile.contact.github).toMatch(/^https:\/\//);
        expect(profile.contact.linkedin).toMatch(/^https:\/\//);
    });

    it('lists the current roles', () => {
        expect(experiences).toEqual(expect.arrayContaining([
            expect.objectContaining({ company: 'Awardit DACH', end: 'Present' }),
            expect.objectContaining({ company: 'Jordan Offers', position: 'Technical Director', url: 'https://jordanoffers.net' }),
            expect.objectContaining({ company: 'Joshops', position: 'Software Architect', url: 'https://joshops.com' })
        ]));
    });

    it('has a valid GitHub calendar', () => {
        expect(typeof github.totalContributions).toBe('number');
        expect(github.weeks.length).toBeGreaterThan(0);
        github.weeks.forEach(week => expect(week.contributionDays.length).toBeGreaterThan(0));
    });
});
