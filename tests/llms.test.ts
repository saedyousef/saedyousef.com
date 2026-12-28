import { expect, it } from 'vitest';
import { portfolio } from '../src/data';
import { createLlmsText } from '../src/llms';

it('puts all content into llms.txt', () => {
    const { profile, experiences, projects, skills, recommendations, education } = portfolio;
    const text = createLlmsText(portfolio);

    expect(text.startsWith(`# ${profile.name}\n\n> `)).toBe(true);
    [
        ...profile.about,
        ...profile.more,
        ...experiences.flatMap(({ position, company }) => [position, company]),
        ...projects.flatMap(({ title, description, links }) => [title, description, ...links.map(({ href }) => href)]),
        ...Object.values(skills.skills).flat(),
        ...recommendations.flatMap(({ name, quote }) => [name, quote]),
        ...education.map(({ institution }) => institution),
        profile.contact.email
    ].forEach(part => expect(text).toContain(part));
    expect(text).not.toContain(', Freelance');
    expect(text).not.toMatch(/undefined|\[object/);
});
