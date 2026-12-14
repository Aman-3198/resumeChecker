const router = require('express').Router();
const {
  getDashboard, getStudentDetail, getNotReadyStudents, exportCsv, getAnalytics,
} = require('../controllers/officerController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('placement_officer', 'admin'));

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);
router.get('/students/not-ready', getNotReadyStudents);
router.get('/students/:studentId', getStudentDetail);
router.get('/export/csv', exportCsv);

module.exports = router;
