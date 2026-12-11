const { Router } = require('express');
const controller = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  listRules,
  searchRules,
  createEventRules,
  updateEventRules,
  addSeatsRules,
} = require('../validators/event.validator');
const { bookTicketsRules } = require('../validators/booking.validator');

const router = Router();

// Every event route needs a logged-in user.
router.use(authenticate);

router.get('/', validate(listRules), controller.list);
// /search must come before /:id, or Express would treat "search" as an id.
router.get('/search', validate(searchRules), controller.search);
router.get('/:id', controller.getOne);

// Any logged-in user can book.
router.post('/:id/book', validate(bookTicketsRules), bookingController.book);

// Admin only. The role check happens before validation, so customers get a
// 403 rather than learning which fields would have been invalid.
const adminOnly = authorize('admin');
router.post('/', adminOnly, validate(createEventRules), controller.create);
router.put('/:id', adminOnly, validate(updateEventRules), controller.update);
router.delete('/:id', adminOnly, controller.remove);
router.post('/:id/add-seats', adminOnly, validate(addSeatsRules), controller.addSeats);

module.exports = router;
