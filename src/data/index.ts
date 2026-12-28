import type { GitHubContributionCalendar, PortfolioData, Project, SiteData } from '../types';
import education from './education.json';
import experiences from './experiences.json';
import github from './github_activities.json';
import profile from './profile.json';
import projects from './projects.json';
import recommendations from './recommendations.json';
import site from './site.json';
import skills from './skills.json';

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
