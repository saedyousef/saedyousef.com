import { renderSnake } from './snake';
import { renderTerminal } from './terminal';
import type { ContributionDay, Experience, PortfolioData, ProfileData, Project, Recommendation, SiteLink } from './types';
import { el, joined, link, rich } from './utils/dom';
import { highlight } from './utils/highlight';

function fill(selector: string, ...children: Array<Node | string>): void {
    document.querySelector(selector)?.replaceChildren(...children);
}

function siteLink(item: SiteLink, profile: ProfileData): HTMLAnchorElement {
    return link(item.label, item.url ?? (item.urlKey ? profile.contact[item.urlKey] : ''));
}

function row(label: Array<Node | string>, ...content: Array<Node | string>): HTMLElement {
    return el('div', 'row', el('div', 'row-label', ...label), el('div', 'row-body', ...content));
}

function renderRole(experience: Experience): HTMLElement {
    const { company, url, position, start, end, location, workType, description } = experience;
    const heading = el('h3', '', position);

    if (company !== 'Freelance') {
        heading.append(', ', url ? link(company, url) : company);
    }

    const place = workType === 'Remote' && location !== 'Remote' ? `${location}, remote` : location;

    const until = end === 'Present' ? el('span', 'now', 'now') : end;

    return row(
        [el('p', '', `${start} to `, until), el('p', '', place)],
        heading,
        ...description.split('\n').map(paragraph => el('p', '', ...rich(paragraph)))
    );
}

function renderRecommendation({ name, relation, quote }: Recommendation): HTMLElement {
    return row([el('p', 'name', name), el('p', '', relation)], el('blockquote', '', `“${quote}”`));
}

function renderProject(project: Project): HTMLElement {
    const text = el(
        'div', '',
        el('h3', '', project.title),
        el('p', '', project.description),
        el('p', 'links', ...joined(project.links.map(item => link(item.label, item.href)), ' '))
    );
    const article = el('article', 'project', text);

    if (project.code) {
        const code = el('pre', '', el('code', '', ...highlight(project.code.text, project.code.language)));
        code.tabIndex = 0;
        code.setAttribute('aria-label', `${project.title} example`);
        article.append(code);
    }

    if (project.images) {
        article.append(el('div', 'project-images', ...project.images.map(image => Object.assign(el('img'), image))));
    }

    return article;
}

function formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });
}

function describeDay(day: ContributionDay): string {
    return `${day.contributionCount} contribution${day.contributionCount === 1 ? '' : 's'} on ${formatDate(day.date)}`;
}

function renderActivity(github: PortfolioData['github'], onPlay: () => void): void {
    const section = document.querySelector<HTMLElement>('#activity');
    const latest = github.weeks.at(-1)?.contributionDays.at(-1);

    if (!section || !latest) {
        section?.setAttribute('hidden', '');
        return;
    }

    const count = `${github.totalContributions.toLocaleString('en')} contributions`;
    const period = `on GitHub in the year up to ${formatDate(latest.date)}`;

    fill('#activity .section-body', row(
        [el('p', '', count), el('p', '', period)],
        renderSnake(github, describeDay, `${count} ${period}`, onPlay)
    ));
}

export function renderPage(data: PortfolioData): void {
    const { site, profile, experiences, recommendations, skills, projects, github } = data;
    const terminal = document.querySelector<HTMLElement>('.terminal');

    document.title = `${profile.name}, ${profile.title}`;
    fill('h1', profile.name);
    fill('.intro', profile.subtitle);
    const shell = terminal && renderTerminal(terminal, data, document.querySelector('#references'));

    fill('#experience .section-body', ...experiences.map(renderRole));
    fill(
        '#references .section-body',
        ...recommendations.map(renderRecommendation),
        row([], link('Read them in full on LinkedIn', `${profile.contact.linkedin}/details/recommendations/`))
    );
    fill('#work .section-body', ...projects.map(renderProject));
    fill('#skills .section-body', ...Object.entries(skills.skills).map(([group, items]) => row([group], items.join(', '))));
    renderActivity(github, () => void shell?.open('snake'));
    fill(
        '#contact .section-body',
        el('p', 'email', link(profile.contact.email, `mailto:${profile.contact.email}`)),
        el('p', 'links', ...joined(site.contactLinks.map(item => siteLink(item, profile)), ' '))
    );

    document.body.classList.remove('loading');
    showTarget();
}

/** The sections only exist now, so jump to the one the address asked for. */
function showTarget(): void {
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target?.id === 'references') {
        target.hidden = false;
    }
    target?.scrollIntoView();
}
