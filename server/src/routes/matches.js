const router = require('express').Router();
const { getMatchesForResume } = require('../controllers/matchController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/:resumeId', getMatchesForResume);

module.exports = router;
