const router = require('express').Router();
const {
  uploadResume, getMyResumes, getResumeById, deleteResume, getAnalysis, retriggerAnalysis,
} = require('../controllers/resumeController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(authenticate);

router.post('/', upload.single('resume'), uploadResume);
router.get('/', getMyResumes);
router.get('/:id', getResumeById);
router.delete('/:id', deleteResume);
router.get('/:id/analysis', getAnalysis);
router.post('/:id/reanalyse', retriggerAnalysis);

module.exports = router;
