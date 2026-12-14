const router = require('express').Router();
const {
  startSession, submitAnswer, completeSession, getMySessions, getSessionById,
} = require('../controllers/interviewController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { StartInterviewSchema, SubmitAnswerSchema } = require('../utils/schemas');

router.use(authenticate);

router.post('/sessions',                        validate(StartInterviewSchema), startSession);
router.get('/sessions',                         getMySessions);
router.get('/sessions/:sessionId',              getSessionById);
router.post('/sessions/:sessionId/answers',     validate(SubmitAnswerSchema), submitAnswer);
router.post('/sessions/:sessionId/complete',    completeSession);

module.exports = router;
