import { getUserPreferences, updateUserPreferences } from '../../src/services/userPreferences';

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
});
