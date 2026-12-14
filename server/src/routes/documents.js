const router = require('express').Router();
const {
  generateCoverLetter, generateLinkedIn, getMyDocuments, getDocumentById,
} = require('../controllers/documentsController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { GenerateCoverLetterSchema, GenerateLinkedInSchema } = require('../utils/schemas');

router.use(authenticate);

router.post('/cover-letter',      validate(GenerateCoverLetterSchema), generateCoverLetter);
router.post('/linkedin-summary',  validate(GenerateLinkedInSchema),    generateLinkedIn);
router.get('/',                   getMyDocuments);
router.get('/:id',                getDocumentById);

module.exports = router;
