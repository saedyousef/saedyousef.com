import { el } from './dom';

/** One pattern per language. The name of the group that matches becomes the colour class. */
const PATTERNS = {
    php: /(?<string>'[^']*')|(?<variable>\$\w+)|(?<function>\w+(?=\())|(?<type>[A-Z]\w*)|(?<number>\d+(?:\.\d+)?)/g,
    yaml: /(?<key>[\w-]+(?=:))|(?<string>[^\s:][^:\n]*$)/gm,
    http: /(?<keyword>^[A-Z]+(?= \/))|(?<function>\/\S+)|(?<key>"[^"]*"(?=:))|(?<string>"[^"]*")/g,
    json: /(?<key>"[^"]*"(?=:))|(?<string>"[^"]*")|(?<keyword>\b(?:true|false|null)\b)|(?<number>-?\d+(?:\.\d+)?)/g
};

export type Language = keyof typeof PATTERNS;

export function highlight(code: string, language: Language): Array<Node | string> {
    const parts: Array<Node | string> = [];
    let end = 0;

    code.replace(PATTERNS[language], (match: string, ...args: unknown[]) => {
        const groups = args[args.length - 1] as Record<string, string | undefined>;
        const start = args[args.length - 3] as number;
        const kind = Object.keys(groups).find(name => groups[name] !== undefined);

        parts.push(code.slice(end, start), el('span', `code-${kind}`, match));
        end = start + match.length;
        return match;
    });

    return [...parts, code.slice(end)];
}
