export type Language = 'en' | 'ru';
export type Translation = readonly [english: string, russian: string];

export function localizedAttributes(attributes: Record<string, Translation>) {
    return {
        ...Object.fromEntries(Object.entries(attributes).map(([name, [english]]) => [name, english])),
        'data-localized-attributes': JSON.stringify(attributes),
    };
}

export function getLanguage(): Language {
    return document.documentElement.lang === 'ru' ? 'ru' : 'en';
}

export function preferredLanguage(): Language {
    try {
        const saved = localStorage.getItem('site-language');
        if(saved === 'en' || saved === 'ru') return saved;
    } catch {
    }
    return navigator.language.toLowerCase().split('-')[0] === 'ru' ? 'ru' : 'en';
}

export function setLanguage(language: Language) {
    const index = language === 'ru' ? 1 : 0;
    document.documentElement.lang = language;
    for(const element of document.querySelectorAll('[data-localized-text]')) {
        const text = JSON.parse(element.getAttribute('data-localized-text')!) as Translation;
        element.textContent = text[index];
    }
    for(const element of document.querySelectorAll('[data-localized-attributes]')) {
        const attributes = JSON.parse(element.getAttribute('data-localized-attributes')!) as Record<string, Translation>;
        for(const [name, text] of Object.entries(attributes)) element.setAttribute(name, text[index]);
    }
    document.dispatchEvent(new Event('site-language-change'));
}
