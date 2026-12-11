const { Router } = require('express');
const controller = require('../controllers/event.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { listRules, searchRules } = require('../validators/event.validator');

const router = Router();

// Every event route needs a logged-in user.
router.use(authenticate);

router.get('/', validate(listRules), controller.list);
// /search must come before /:id, or Express would treat "search" as an id.
router.get('/search', validate(searchRules), controller.search);
router.get('/:id', controller.getOne);

module.exports = router;
