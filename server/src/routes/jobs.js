const router  = require('express').Router();
const { getJobs, getJobById, createJob, updateJob, deleteJob } = require('../controllers/jobController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CreateJobSchema, UpdateJobSchema } = require('../utils/schemas');

// Public
router.get('/',    getJobs);
router.get('/:id', getJobById);

// Officer / admin only
router.post(
  '/',
  authenticate,
  authorize('placement_officer', 'admin'),
  validate(CreateJobSchema),
  createJob
);
router.patch(
  '/:id',
  authenticate,
  authorize('placement_officer', 'admin'),
  validate(UpdateJobSchema),
  updateJob
);
router.delete(
  '/:id',
  authenticate,
  authorize('placement_officer', 'admin'),
  deleteJob
);

module.exports = router;
