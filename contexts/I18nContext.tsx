import React, { createContext, useState, useEffect, useCallback } from 'react';

type Locale = 'en' | 'pt-pt';
type Translations = Record<string, any>;

interface I18nContextType {
    language: Locale;
    setLanguage: (language: Locale) => void;
    t: (key: string, options?: Record<string, string | number>) => any;
}

export const I18nContext = createContext<I18nContextType | undefined>(undefined);

const getNestedTranslation = (translations: Translations, key: string): any => {
    return key.split('.').reduce((obj, k) => (obj && obj[k] !== undefined) ? obj[k] : undefined, translations);
};

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [language, setLanguageState] = useState<Locale>('en');
    const [translations, setTranslations] = useState<Record<Locale, Translations> | null>(null);

    useEffect(() => {
        const loadTranslations = async () => {
            try {
                // Use fetch with absolute paths, which is reliable for HTTP requests from the root document.
                const [enRes, ptRes] = await Promise.all([
                    fetch('/i18n/locales/en.json'),
                    fetch('/i18n/locales/pt-pt.json')
                ]);
                if (!enRes.ok || !ptRes.ok) {
                    throw new Error(`Failed to load translation files: ${enRes.statusText}, ${ptRes.statusText}`);
                }
                const enData = await enRes.json();
                const ptData = await ptRes.json();
                setTranslations({
                    en: enData,
                    'pt-pt': ptData
                });
            } catch (error) {
                console.error("Error loading translations:", error);
                // Fallback to empty objects to prevent crashing
                setTranslations({ en: {}, 'pt-pt': {} });
            }
        };
        loadTranslations();
    }, []);

    useEffect(() => {
        // This effect runs once translations are loaded
        if (!translations) return;

        const savedLanguage = localStorage.getItem('language') as Locale;
        if (savedLanguage && translations[savedLanguage]) {
            setLanguageState(savedLanguage);
        } else {
            const browserLang = navigator.language.toLowerCase();
            if (browserLang.startsWith('pt')) {
                setLanguageState('pt-pt');
            } else {
                setLanguageState('en');
            }
        }
    }, [translations]);

    const setLanguage = (lang: Locale) => {
        localStorage.setItem('language', lang);
        setLanguageState(lang);
    };

    const t = useCallback((key: string, options?: Record<string, string | number>): any => {
        if (!translations) {
            return key; // Return key if translations aren't loaded yet
        }

        let translation = getNestedTranslation(translations[language], key);
        
        if (translation === undefined) {
            console.warn(`Translation key "${key}" not found for language "${language}". Falling back to English.`);
            translation = getNestedTranslation(translations['en'], key);
            if (translation === undefined) {
                console.error(`Fallback translation key "${key}" not found in English.`);
                return key;
            }
        }

        if (typeof translation === 'string' && options) {
            return translation.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
                return options[varName]?.toString() || `{{${varName}}}`;
            });
        }
        
        return translation;
    }, [language, translations]);
    
    // Render nothing until translations are loaded to prevent the app from showing untranslated keys
    if (!translations) {
        return null;
    }

    return (
        <I18nContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </I18nContext.Provider>
    );
};
