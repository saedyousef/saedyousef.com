import { describe, expect, it } from 'vitest';
import { portfolio } from '../src/data';
import { highlight, type Language } from '../src/utils/highlight';

describe('code samples', () => {
    function colours(code: string, language: Language): string[] {
        const element = document.createElement('code');
        element.append(...highlight(code, language));
        expect(element.textContent).toBe(code);
        return [...element.children].map(part => `${part.className.replace('code-', '')} ${part.textContent}`);
    }

    it('colours each language without changing the text', () => {
        portfolio.projects.forEach(({ code }) => {
            if (code) {
                expect(colours(code.text, code.language)).not.toHaveLength(0);
            }
        });
        expect(colours("$a->run(Hook::of(['id' => 12.5]))", 'php'))
            .toEqual(['variable $a', 'function run', 'type Hook', 'function of', "string 'id'", 'number 12.5']);
        expect(colours('- uses: me/action@v1\n  with:', 'yaml')).toEqual(['key uses', 'string me/action@v1', 'key with']);
        expect(colours('POST /repos/x\n{ "ref": "main" }', 'http'))
            .toEqual(['keyword POST', 'function /repos/x', 'key "ref"', 'string "main"']);
        expect(colours('{ "end": "Present", "open": true, "count": 12 }', 'json'))
            .toEqual(['key "end"', 'string "Present"', 'key "open"', 'keyword true', 'key "count"', 'number 12']);
    });
});
