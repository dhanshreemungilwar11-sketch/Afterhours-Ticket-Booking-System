import { Router } from 'express';
import * as controller from '../controllers/booking.controller';
import authenticate from '../middleware/authenticate';

const router = Router();

router.use(authenticate);
router.get('/me', controller.listMine);
router.post('/:id/cancel', controller.cancel);

export default router;
