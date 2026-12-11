const { Router } = require('express');
const controller = require('../controllers/booking.controller');
const authenticate = require('../middleware/authenticate');

const router = Router();

router.use(authenticate);
router.get('/me', controller.listMine);
router.post('/:id/cancel', controller.cancel);

module.exports = router;
