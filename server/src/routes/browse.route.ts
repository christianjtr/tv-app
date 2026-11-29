import { Router } from 'express';
import * as BrowseController from '@controllers/browse.controller';

const router = Router();

router.get('/countries', BrowseController.getCountries);
router.get('/', BrowseController.checkCatalogQuery, BrowseController.getCatalog);

export default router;
