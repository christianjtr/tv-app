import { default as CacheServices } from '@cache';

export interface CacheServiceInterface {
    generateKey: (values: string[]) => string;
    retrieveOrLoad: <T>(key: string, load: () => Promise<T>) => Promise<T>;
}

// shortcut: in-flight requests are process-local; use a shared store if requests span multiple server instances.
const inFlightRequests = new Map<string, Promise<unknown>>();

export default {
    generateKey: (values: string[]): string => {
        return `__CACHED__${values.join('_')}`;
    },
    retrieveOrLoad: async <T>(key: string, load: () => Promise<T>): Promise<T> => {
        const cached = CacheServices.getData(key);
        if (cached !== undefined) return cached as T;

        const pending = inFlightRequests.get(key);
        if (pending) return pending as Promise<T>;

        const request = load()
            .then((value) => {
                CacheServices.storageData(key, value);
                return value;
            })
            .finally(() => inFlightRequests.delete(key));
        inFlightRequests.set(key, request);
        return request;
    },
} as CacheServiceInterface;
