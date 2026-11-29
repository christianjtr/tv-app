import { getBrowserRegion, getUserPreferences, updateUserPreferences } from '../../src/services/userPreferences';

describe('user preferences', () => {
    beforeEach(() => localStorage.clear());

    it('ignores malformed stored values', () => {
        localStorage.setItem('tv-app.preferences', '{');

        expect(getUserPreferences()).toEqual({});
    });

    it('preserves valid preferences when updating the region', () => {
        localStorage.setItem('tv-app.preferences', JSON.stringify({ genreIds: [18], providerIds: [8], region: 'US' }));

        updateUserPreferences({ region: 'CL' });

        expect(getUserPreferences()).toEqual({ genreIds: [18], providerIds: [8], region: 'CL' });
    });

    it('uses the browser locale region only when it is a two-letter country code', () => {
        const originalLanguage = navigator.language;
        Object.defineProperty(navigator, 'language', { configurable: true, value: 'es-CL' });
        expect(getBrowserRegion()).toBe('CL');

        Object.defineProperty(navigator, 'language', { configurable: true, value: 'en' });
        expect(getBrowserRegion()).toBeUndefined();

        Object.defineProperty(navigator, 'language', { configurable: true, value: originalLanguage });
    });

    it('reports when local preferences cannot be persisted', () => {
        const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('Storage unavailable');
        });

        expect(updateUserPreferences({ region: 'US' })).toBe(false);
        setItem.mockRestore();
    });
});
