import CacheServices from '../../../src/services/cache.services';

describe('cache services', () => {
    it('shares an in-flight load and returns the cached result on later calls', async () => {
        const key = `single-flight-${Date.now()}`;
        const load = jest.fn().mockResolvedValue({ results: [] });

        const [first, second] = await Promise.all([CacheServices.retrieveOrLoad(key, load), CacheServices.retrieveOrLoad(key, load)]);

        expect(load).toHaveBeenCalledTimes(1);
        expect(first).toEqual({ results: [] });
        expect(second).toEqual(first);
        await expect(CacheServices.retrieveOrLoad(key, load)).resolves.toEqual(first);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('clears failed in-flight loads so a later request can retry', async () => {
        const key = `single-flight-retry-${Date.now()}`;
        const load = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('recovered');

        await expect(CacheServices.retrieveOrLoad(key, load)).rejects.toThrow('offline');
        await expect(CacheServices.retrieveOrLoad(key, load)).resolves.toBe('recovered');
        expect(load).toHaveBeenCalledTimes(2);
    });
});
