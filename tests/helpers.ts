import { readFileSync } from 'node:fs';
import { portfolio } from '../src/data';
import { renderPage } from '../src/page';
import type { PortfolioData } from '../src/types';

const pageBody = /<body[^>]*>([\s\S]*?)<noscript>/.exec(readFileSync('index.html', 'utf8'))?.[1] ?? '';

/** Starts from the real index.html and fills it like the browser does. */
export function openPage(changes: Partial<PortfolioData> = {}): void {
    document.body.innerHTML = pageBody;
    document.body.className = 'loading';
    renderPage({ ...portfolio, ...changes });
}

export function text(selector: string): string {
    return document.querySelector(selector)?.textContent ?? '';
}
