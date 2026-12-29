import type { Language } from './utils/highlight';

export interface ProfileData {
    name: string;
    title: string;
    subtitle: string;
    about: string[];
    more: string[];
    patch: { apps: number; minutes: number };
    contact: {
        email: string;
        github: string;
        linkedin: string;
        website: string;
    };
}

export interface SiteLink {
    label: string;
    url?: string;
    urlKey?: keyof ProfileData['contact'];
}

export interface SiteData {
    canonicalDomain: string;
    theme?: string;
    contactLinks: SiteLink[];
}

export interface Experience {
    company: string;
    url?: string;
    position: string;
    location: string;
    start: string;
    end: string;
    workType: string;
    description: string;
}

export interface Recommendation {
    name: string;
    relation: string;
    quote: string;
}

export interface Education {
    institution: string;
    degree: string;
    field: string;
    start: string;
    end: string;
    location: string;
}

export interface Skills {
    skills: Record<string, string[]>;
}

export interface Project {
    title: string;
    description: string;
    code?: { language: Language; text: string };
    images?: Array<{ src: string; alt: string; width: number; height: number }>;
    links: Array<{ label: string; href: string }>;
}

export type ContributionLevel = 'NONE' | 'FIRST_QUARTILE' | 'SECOND_QUARTILE' | 'THIRD_QUARTILE' | 'FOURTH_QUARTILE';

export interface ContributionDay {
    date: string;
    contributionCount: number;
    contributionLevel: ContributionLevel;
}

export interface ContributionWeek {
    firstDay: string;
    contributionDays: ContributionDay[];
}

export interface GitHubContributionCalendar {
    totalContributions: number;
    weeks: ContributionWeek[];
}

export interface PortfolioData {
    site: SiteData;
    profile: ProfileData;
    experiences: Experience[];
    recommendations: Recommendation[];
    education: Education[];
    skills: Skills;
    projects: Project[];
    github: GitHubContributionCalendar;
}
