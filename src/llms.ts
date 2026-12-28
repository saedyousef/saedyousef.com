import type { PortfolioData } from './types';

const plain = (text: string): string => text.replaceAll('**', '').replaceAll('\n', ' ');

/** The whole page as Markdown, for AI assistants that do not run JavaScript. See https://llmstxt.org */
export function createLlmsText({ profile, experiences, projects, skills, recommendations, education }: PortfolioData): string {
    const { contact } = profile;
    const current = experiences.filter(({ end }) => end === 'Present').map(({ position, company }) => `${position} at ${company}`);

    const sections: Record<string, string[]> = {
        'Experience': experiences.map(({ position, company, url, start, end, location, description }) => {
            const employer = company === 'Freelance' ? '' : `, ${url ? `[${company}](${url})` : company}`;
            return `- **${position}${employer}** (${start} to ${end}, ${location}): ${plain(description)}`;
        }),
        'Work': projects.map(({ title, description, links }) =>
            `- **${title}**: ${description} ${links.map(({ label, href }) => `[${label}](${href})`).join(', ')}`),
        'Skills': Object.entries(skills.skills).map(([group, items]) => `- ${group}: ${items.join(', ')}`),
        'What people say': recommendations.map(({ name, relation, quote }) => `- "${quote}" (${name}: ${relation})`),
        'Education': education.map(({ degree, field, institution, start, end }) =>
            `- ${degree} in ${field}, ${institution}, ${start} to ${end}`),
        'Contact': [
            `- Email: ${contact.email}`,
            `- [Website](${contact.website})`,
            `- [GitHub](${contact.github})`,
            `- [LinkedIn](${contact.linkedin})`
        ]
    };

    return [
        `# ${profile.name}`,
        `> ${current.join('. ')}.`,
        `This is the content of ${contact.website} as plain text. "I" and "my" mean ${profile.name}, except inside the quotes from other people.`,
        ...profile.about,
        ...profile.more,
        ...Object.entries(sections).map(([title, lines]) => `## ${title}\n\n${lines.join('\n')}`)
    ].join('\n\n') + '\n';
}
