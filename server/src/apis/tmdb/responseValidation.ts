import Joi from 'joi';
import { UpstreamError } from './httpClient';

export const movieSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    title: Joi.string().required(),
}).unknown(true);

const genreSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    name: Joi.string().required(),
}).unknown(true);

const personSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    name: Joi.string().required(),
    profile_path: Joi.string().allow(null).required(),
}).unknown(true);

export const movieDetailsSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    title: Joi.string().required(),
    genres: Joi.array().items(genreSchema).required(),
    credits: Joi.object({
        cast: Joi.array()
            .items(personSchema.keys({ character: Joi.string().allow('').required(), order: Joi.number().integer().min(0).required() }))
            .required(),
        crew: Joi.array()
            .items(
                personSchema.keys({
                    department: Joi.string().required(),
                    job: Joi.string().required(),
                })
            )
            .required(),
    })
        .unknown(true)
        .required(),
}).unknown(true);

export const tvShowSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    name: Joi.string().required(),
}).unknown(true);

export const movieListSchema = Joi.object({
    page: Joi.number().integer().min(1).required(),
    results: Joi.array().items(movieSchema).required(),
}).unknown(true);

export const tvShowListSchema = Joi.object({
    page: Joi.number().integer().min(1).required(),
    results: Joi.array().items(tvShowSchema).required(),
}).unknown(true);

export const tvShowDetailsSchema = Joi.object({
    id: Joi.number().integer().min(1).required(),
    name: Joi.string().required(),
    genres: Joi.array().items(genreSchema).required(),
    created_by: Joi.array().items(personSchema).required(),
    next_episode_to_air: Joi.object({
        season_number: Joi.number().integer().min(0).required(),
    })
        .unknown(true)
        .allow(null)
        .required(),
    last_episode_to_air: Joi.object({
        season_number: Joi.number().integer().min(0).required(),
    })
        .unknown(true)
        .allow(null)
        .required(),
    aggregate_credits: Joi.object({
        cast: Joi.array()
            .items(
                personSchema.keys({
                    roles: Joi.array()
                        .items(
                            Joi.object({
                                character: Joi.string().allow('').required(),
                                episode_count: Joi.number().integer().min(0).required(),
                            }).unknown(true)
                        )
                        .required(),
                    total_episode_count: Joi.number().integer().min(0).required(),
                    order: Joi.number().integer().min(0).required(),
                })
            )
            .required(),
    })
        .unknown(true)
        .required(),
    seasons: Joi.array()
        .items(
            Joi.object({
                id: Joi.number().integer().min(0).required(),
                name: Joi.string().required(),
                episode_count: Joi.number().integer().min(0).required(),
                season_number: Joi.number().integer().min(0).required(),
                vote_average: Joi.number().min(0).max(10).required(),
                air_date: Joi.string().allow('', null).required(),
                overview: Joi.string().allow('', null).required(),
                poster_path: Joi.string().allow('', null).required(),
            }).unknown(true)
        )
        .required(),
}).unknown(true);

export default function validateTMDBResponse<T>(response: unknown, schema: Joi.Schema): T {
    const { error, value } = schema.validate(response, { convert: false });
    if (error || value === undefined) throw new UpstreamError();
    return value as T;
}
