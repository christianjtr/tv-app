import HTTPClient, { UpstreamError } from '../../../../src/apis/tmdb/httpClient';

describe('TMDB HTTP client', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        jest.resetAllMocks();
    });

    it('parses successful JSON and applies a request deadline', async () => {
        const timeout = jest.spyOn(AbortSignal, 'timeout');
        const mockedFetch = jest.spyOn(globalThis, 'fetch');
        const body = { page: 1, results: [] };
        mockedFetch.mockResolvedValue({
            ok: true,
            json: jest.fn().mockResolvedValue(body),
        } as unknown as Response);

        await expect(HTTPClient.get('/search/movie')).resolves.toEqual(body);

        const [, options] = mockedFetch.mock.calls[0];
        expect(options?.signal).toBeInstanceOf(AbortSignal);
        expect(timeout).toHaveBeenCalledWith(10_000);
    });

    it('normalizes non-success HTTP responses', async () => {
        const cancel = jest.fn().mockResolvedValue(undefined);
        jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503, body: { cancel } } as unknown as Response);

        await expect(HTTPClient.get('/search/movie')).rejects.toBeInstanceOf(UpstreamError);
        expect(cancel).toHaveBeenCalled();
    });

    it('normalizes network failures', async () => {
        const log = jest.spyOn(console, 'error').mockImplementation();
        jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('request failed for https://api.example.org/search?query=private'));

        await expect(HTTPClient.get('/search/movie')).rejects.toBeInstanceOf(UpstreamError);
        expect(log).toHaveBeenCalledWith('[HTTPCLIENT][TMDB][ERROR]', 'Error');
        expect(log.mock.calls.flat().join(' ')).not.toContain('private');
    });
});
