import { Router } from 'express';
import * as BrowseController from '@controllers/browse.controller';

const router = Router();

router.get('/countries', BrowseController.getCountries);
router.get('/preferences', BrowseController.checkPreferenceOptionsQuery, BrowseController.getPreferenceOptions);
router.get('/top-picks', BrowseController.checkTopPicksQuery, BrowseController.getTopPicks);
router.get('/', BrowseController.checkCatalogQuery, BrowseController.getCatalog);

export default router;
