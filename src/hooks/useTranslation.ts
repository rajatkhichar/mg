import { useApp, Language } from '@/context/AppContext';
import { translations, TranslationKey } from '@/lib/translations';

export function useTranslation() {
    const { language } = useApp();

    const t = (key: TranslationKey): string => {
        return translations[language]?.[key] || translations.en[key] || key;
    };

    return { t, language };
}
