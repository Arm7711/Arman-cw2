import { Router } from 'express';

import accountRoutes from './users.js';

const router = Router();

router.use('/users', accountRoutes);

export default router;