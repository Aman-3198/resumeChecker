const InterviewSession = require('../models/InterviewSession');
const Resume = require('../models/Resume');
const { generateQuestions, evaluateAnswer, generateFinalFeedback } = require('../agents/interviewCoachAgent');
const { success, error } = require('../utils/apiResponse');

exports.startSession = async (req, res) => {
  const { targetRole, resumeId, mode = 'text', numQuestions = 5 } = req.body;
  if (!targetRole) return error(res, 'targetRole required', 400);

  let skills = [];
  if (resumeId) {
    const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
    if (resume) skills = resume.skills || [];
  }

  const { questions } = await generateQuestions({ targetRole, skills, numQuestions: Number(numQuestions) });

  const session = await InterviewSession.create({
    user: req.user._id,
    resume: resumeId || undefined,
    targetRole,
    mode,
    questions,
    answers: [],
  });

  return success(res, { session }, 'Interview session started', 201);
};

exports.submitAnswer = async (req, res) => {
  const { sessionId } = req.params;
  const { questionIndex, answer } = req.body;

  if (answer === undefined || questionIndex === undefined) {
    return error(res, 'questionIndex and answer required', 400);
  }

  const session = await InterviewSession.findOne({ _id: sessionId, user: req.user._id });
  if (!session) return error(res, 'Session not found', 404);
  if (session.status !== 'active') return error(res, 'Session is not active', 400);

  const question = session.questions[questionIndex];
  if (!question) return error(res, 'Invalid questionIndex', 400);

  const evaluation = await evaluateAnswer({ question, answer, targetRole: session.targetRole });

  // Remove any existing answer for this index (re-attempt support)
  session.answers = session.answers.filter((a) => a.questionIndex !== questionIndex);
  session.answers.push({
    questionIndex,
    question,
    answer,
    scores: evaluation.scores,
    overallScore: evaluation.overallScore,
    feedback: evaluation.feedback,
  });

  await session.save();

  // If all questions answered, check if we should auto-complete
  const answered = session.answers.length;
  const total = session.questions.length;
  const nextIndex = answered < total ? answered : null;

  return success(res, {
    evaluation,
    answeredCount: answered,
    totalQuestions: total,
    nextQuestionIndex: nextIndex,
    nextQuestion: nextIndex !== null ? session.questions[nextIndex] : null,
  });
};

exports.completeSession = async (req, res) => {
  const session = await InterviewSession.findOne({ _id: req.params.sessionId, user: req.user._id });
  if (!session) return error(res, 'Session not found', 404);
  if (session.status !== 'active') return error(res, 'Session already completed or abandoned', 400);

  if (session.answers.length === 0) return error(res, 'No answers submitted', 400);

  const finalResult = await generateFinalFeedback({
    targetRole: session.targetRole,
    questions: session.questions,
    answers: session.answers,
  });

  session.status = 'completed';
  session.completedAt = new Date();
  session.overallScore = finalResult.overallScore;
  session.finalFeedback = finalResult.finalFeedback;
  await session.save();

  return success(res, { session }, 'Interview completed');
};

exports.getMySessions = async (req, res) => {
  const sessions = await InterviewSession.find({ user: req.user._id })
    .select('-answers')
    .sort('-createdAt');
  return success(res, { sessions });
};

exports.getSessionById = async (req, res) => {
  const session = await InterviewSession.findOne({ _id: req.params.sessionId, user: req.user._id });
  if (!session) return error(res, 'Session not found', 404);
  return success(res, { session });
};
