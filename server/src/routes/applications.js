const router = require('express').Router();
const { getKanban, addApplication, updateStatus, deleteApplication } = require('../controllers/applicationController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CreateApplicationSchema, UpdateApplicationSchema } = require('../utils/schemas');

router.use(authenticate);

router.get('/kanban', getKanban);
router.post('/',      validate(CreateApplicationSchema), addApplication);
router.patch('/:id',  validate(UpdateApplicationSchema), updateStatus);
router.delete('/:id', deleteApplication);

module.exports = router;
