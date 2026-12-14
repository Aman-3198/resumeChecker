const router = require('express').Router();
const { registerToken, deregisterToken, testPush, listTokens } = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { RegisterTokenSchema } = require('../utils/schemas');

router.use(authenticate);

router.post('/register',   validate(RegisterTokenSchema), registerToken);
router.post('/deregister', deregisterToken);
router.get('/tokens',      listTokens);
router.post('/test',       testPush);

module.exports = router;
