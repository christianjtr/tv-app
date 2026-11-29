import { Request, Response, NextFunction } from 'express';
import HTTPStatus from 'http-status';
import Joi from 'joi';
import { BrowseCategoryOptions, BrowseMediaTypeOptions, BrowseQuery, TimeWindowOptions, TopPicksQuery } from '@tv-app-packages/shared-types';
import { BrowseServices } from '@services';

const regionCategories = ['streaming', 'for-rent', 'in-theatres'] as const;
const regionOptionalCategories = ['upcoming'] as const;
const idsQuerySchema = Joi.string()
    .pattern(/^[1-9]\d*(\|[1-9]\d*){0,19}$/)
    .custom((value: string, helpers) => {
        const ids = value.split('|').map(Number);
        return ids.every(Number.isSafeInteger) ? ids : helpers.error('any.invalid');
    });

export async function checkCatalogQuery(request: Request, _: Response, next: NextFunction): Promise<void> {
    try {
        const querySchema = Joi.object({
            category: Joi.string()
                .valid(...BrowseCategoryOptions)
                .required(),
            mediaType: Joi.string()
                .valid(...BrowseMediaTypeOptions)
                .required(),
            page: Joi.number().integer().min(1).default(1),
            region: Joi.string().pattern(/^[A-Z]{2}$/),
            timeWindow: Joi.string().valid(...TimeWindowOptions),
            timezone: Joi.string().max(100),
        }).custom((value, helpers) => {
            const fixedMediaType =
                value.category === 'on-tv' ? 'tv-show' : ['in-theatres', 'upcoming'].includes(value.category) ? 'movie' : undefined;
            if (fixedMediaType && value.mediaType !== fixedMediaType) return helpers.error('any.invalid');

            const regionRequired = (regionCategories as readonly string[]).includes(value.category);
            const regionOptional = (regionOptionalCategories as readonly string[]).includes(value.category);
            if (regionRequired && !value.region) return helpers.error('any.required');
            if (!regionRequired && !regionOptional && value.region) return helpers.error('any.unknown');

            if (value.category === 'trending' && !value.timeWindow) return helpers.error('any.required');
            if (value.category !== 'trending' && value.timeWindow) return helpers.error('any.unknown');
            if (value.category !== 'on-tv' && value.timezone) return helpers.error('any.unknown');

            return value;
        });

        const safeFields = await querySchema.validateAsync(request.query);
        request.safeFields = { ...(request.safeFields || {}), ...safeFields };
        next();
    } catch (error) {
        next(error);
    }
}

export async function getCatalog(request: Request, response: Response, next: NextFunction): Promise<void> {
    try {
        const result = await BrowseServices.getCatalog(request.safeFields as BrowseQuery);
        response.status(HTTPStatus.OK).json(result);
    } catch (error) {
        next(error);
    }
}

export async function getCountries(_: Request, response: Response, next: NextFunction): Promise<void> {
    try {
        const countries = await BrowseServices.getCountries();
        response.status(HTTPStatus.OK).json(countries);
    } catch (error) {
        next(error);
    }
}

export async function checkPreferenceOptionsQuery(request: Request, _: Response, next: NextFunction): Promise<void> {
    try {
        const { region } = await Joi.object({
            region: Joi.string().pattern(/^[A-Z]{2}$/),
        }).validateAsync(request.query);
        request.safeFields = { ...(request.safeFields || {}), region };
        next();
    } catch (error) {
        next(error);
    }
}

export async function getPreferenceOptions(request: Request, response: Response, next: NextFunction): Promise<void> {
    try {
        const { region } = request.safeFields as { region?: string };
        response.status(HTTPStatus.OK).json(await BrowseServices.getPreferenceOptions(region));
    } catch (error) {
        next(error);
    }
}

export async function checkTopPicksQuery(request: Request, _: Response, next: NextFunction): Promise<void> {
    try {
        const querySchema = Joi.object({
            region: Joi.string().pattern(/^[A-Z]{2}$/),
            genreIds: idsQuerySchema,
            providerIds: idsQuerySchema,
            timezone: Joi.string().max(100),
        }).custom((value, helpers) => (value.providerIds?.length && !value.region ? helpers.error('any.required') : value));
        const query = await querySchema.validateAsync(request.query);
        request.safeFields = { ...(request.safeFields || {}), ...query };
        next();
    } catch (error) {
        next(error);
    }
}

export async function getTopPicks(request: Request, response: Response, next: NextFunction): Promise<void> {
    try {
        response.status(HTTPStatus.OK).json(await BrowseServices.getTopPicks(request.safeFields as TopPicksQuery));
    } catch (error) {
        next(error);
    }
}
