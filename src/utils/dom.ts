type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className = '',
    ...children: Child[]
): HTMLElementTagNameMap[K] {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    element.append(...children);
    return element;
}

export function svg<K extends keyof SVGElementTagNameMap>(
    tag: K,
    attributes: Record<string, string | number>,
    ...children: SVGElement[]
): SVGElementTagNameMap[K] {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
    element.append(...children);
    return element;
}

export function link(label: string, href: string, className = ''): HTMLAnchorElement {
    const anchor = el('a', className, label);
    anchor.href = href;

    if (href.startsWith('http')) {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
    }

    return anchor;
}

/** Turns `**text**` into <strong>, so the datasets can mark what should stand out. */
export function rich(text: string): Child[] {
    return text.split(/\*\*(.+?)\*\*/).map((part, index) => index % 2 ? el('strong', '', part) : part);
}

/** Puts `separator` between the items, so links and text can be listed inline. */
export function joined(items: Child[], separator: string): Child[] {
    return items.flatMap((item, index) => index === 0 ? [item] : [separator, item]);
}

/** Whether to skip animations: the visitor asked for that, or the browser cannot run them. */
export function prefersStill(): boolean {
    return !('animate' in Element.prototype) || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
