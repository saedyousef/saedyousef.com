import type { GitHubContributionCalendar, PortfolioData, Project, SiteData } from '../types';
import education from './education.json' with { type: 'json' };
import experiences from './experiences.json' with { type: 'json' };
import github from './github_activities.json' with { type: 'json' };
import profile from './profile.json' with { type: 'json' };
import projects from './projects.json' with { type: 'json' };
import recommendations from './recommendations.json' with { type: 'json' };
import site from './site.json' with { type: 'json' };
import skills from './skills.json' with { type: 'json' };

/** Everything the page shows. The build puts it into the script, so nothing has to load later. */
export const portfolio: PortfolioData = {
    site: site as SiteData,
    profile,
    experiences,
    recommendations,
    education,
    skills,
    projects: projects as Project[],
    github: github as GitHubContributionCalendar
};
