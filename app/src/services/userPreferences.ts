export type UserPreferences = {
    region?: string;
    genreIds?: number[];
    providerIds?: number[];
};

const STORAGE_KEY = 'tv-app.preferences';
const isCountryCode = (value: unknown): value is string => typeof value === 'string' && /^[A-Z]{2}$/.test(value);
const isIdList = (value: unknown): value is number[] => Array.isArray(value) && value.every((id) => Number.isInteger(id) && id > 0);

export function getBrowserRegion(): string | undefined {
    try {
        const region = new Intl.Locale(navigator.language).region?.toUpperCase();
        return region && isCountryCode(region) ? region : undefined;
    } catch {
        return undefined;
    }
}

export function getUserPreferences(): UserPreferences {
    try {
        const preferences: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
        if (typeof preferences !== 'object' || preferences === null || Array.isArray(preferences)) return {};

        const record = preferences as Record<string, unknown>;
        return {
            ...(isCountryCode(record.region) && { region: record.region }),
            ...(isIdList(record.genreIds) && { genreIds: record.genreIds }),
            ...(isIdList(record.providerIds) && { providerIds: record.providerIds }),
        };
    } catch {
        return {};
    }
}

export function updateUserPreferences(updates: Partial<UserPreferences>): boolean {
    try {
        const preferences = { ...getUserPreferences(), ...updates };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
        return true;
    } catch {
        return false;
    }
}
