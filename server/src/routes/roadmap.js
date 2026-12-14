const router = require('express').Router();
const { getRoadmap, toggleSkillComplete } = require('../controllers/roadmapController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/:resumeId', getRoadmap);
router.patch('/:resumeId/skills/:skillId/toggle', toggleSkillComplete);

module.exports = router;
