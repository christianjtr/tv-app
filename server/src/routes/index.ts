import { Router } from 'express';
import HTTPStatus from 'http-status';
import { rateLimit } from 'express-rate-limit';
import movieRouter from './movie.route';
import tvShowRouter from './tvshow.route';
import browseRouter from './browse.route';

const router = Router();
// shortcut: this limiter is per process; use a shared store if the API scales to multiple instances.
const catalogRateLimiter = rateLimit({
    windowMs: 60_000,
    // The multi-spec browser run exercises more routes than the production request budget.
    limit: process.env.NODE_ENV === 'e2e' ? 500 : 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) => {
        response.status(HTTPStatus.TOO_MANY_REQUESTS).json({ error: { message: 'Too many requests' } });
    },
});

router.use('/movies', catalogRateLimiter, movieRouter);
router.use('/tv-shows', catalogRateLimiter, tvShowRouter);
router.use('/browse', catalogRateLimiter, browseRouter);

export default router;
