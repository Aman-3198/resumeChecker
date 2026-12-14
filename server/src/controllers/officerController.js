const User = require('../models/User');
const Resume = require('../models/Resume');
const InterviewSession = require('../models/InterviewSession');
const Application = require('../models/Application');
const Roadmap = require('../models/Roadmap');
const Batch = require('../models/Batch');
const { success, error } = require('../utils/apiResponse');

/**
 * Returns batch readiness overview for the officer's batches.
 */
exports.getDashboard = async (req, res) => {
  const officer = req.user;
  const batchFilter = officer.managedBatches?.length
    ? { _id: { $in: officer.managedBatches } }
    : {};

  const batches = await Batch.find({ ...batchFilter, isActive: true });
  const batchIds = batches.map((b) => b._id);

  const students = await User.find({ role: 'student', batch: { $in: batchIds }, isActive: true })
    .select('name email department batch readinessScore targetRole')
    .populate('batch', 'name year department');

  const summary = {
    totalStudents: students.length,
    readyCount: students.filter((s) => s.readinessScore >= 70).length,
    notReadyCount: students.filter((s) => s.readinessScore < 50).length,
    avgReadiness: students.length
      ? Math.round(students.reduce((acc, s) => acc + s.readinessScore, 0) / students.length)
      : 0,
  };

  return success(res, { batches, students, summary });
};

/**
 * Per-student detailed readiness breakdown.
 */
exports.getStudentDetail = async (req, res) => {
  const { studentId } = req.params;

  // Verify the student belongs to one of the officer's batches
  const student = await User.findById(studentId).populate('batch', 'name year');
  if (!student || student.role !== 'student') return error(res, 'Student not found', 404);

  const isAuthorized =
    req.user.managedBatches?.length === 0 ||
    req.user.managedBatches.some((b) => b.toString() === student.batch?._id?.toString());

  if (!isAuthorized) return error(res, 'Not authorized to view this student', 403);

  const [latestResume, latestInterview, roadmap, appCount] = await Promise.all([
    Resume.findOne({ user: studentId, analysisStatus: 'done' }).sort('-createdAt').select('atsScore targetRole'),
    InterviewSession.findOne({ user: studentId, status: 'completed' }).sort('-createdAt').select('overallScore'),
    Roadmap.findOne({ user: studentId }).sort('-createdAt').select('gapClosurePercent totalSkillsRequired'),
    Application.countDocuments({ user: studentId }),
  ]);

  const readinessBreakdown = {
    resumeScore: latestResume?.atsScore || 0,
    interviewScore: latestInterview?.overallScore || 0,
    gapClosure: roadmap?.gapClosurePercent || 0,
    applicationActivity: Math.min(appCount * 10, 100), // 10 pts per app, max 100
  };

  const composite = Math.round(
    readinessBreakdown.resumeScore * 0.35 +
    readinessBreakdown.interviewScore * 0.3 +
    readinessBreakdown.gapClosure * 0.2 +
    readinessBreakdown.applicationActivity * 0.15
  );

  return success(res, { student, readinessBreakdown, compositeScore: composite });
};

/**
 * List students who are "not ready" (composite < threshold).
 */
exports.getNotReadyStudents = async (req, res) => {
  const { threshold = 50, batchId, department } = req.query;

  const filter = { role: 'student', isActive: true, readinessScore: { $lt: Number(threshold) } };
  if (batchId) filter.batch = batchId;
  if (department) filter.department = department;

  if (req.user.managedBatches?.length) {
    filter.batch = { $in: req.user.managedBatches };
    if (batchId) filter.batch = batchId; // narrow further if batchId given
  }

  const students = await User.find(filter)
    .select('name email department batch readinessScore targetRole')
    .populate('batch', 'name year');

  return success(res, { students, threshold: Number(threshold) });
};

/**
 * CSV export of all students in officer's batches.
 */
exports.exportCsv = async (req, res) => {
  const filter = { role: 'student', isActive: true };
  if (req.user.managedBatches?.length) filter.batch = { $in: req.user.managedBatches };

  const students = await User.find(filter)
    .select('name email department college batch readinessScore targetRole createdAt')
    .populate('batch', 'name year');

  const header = 'Name,Email,Department,College,Batch,ReadinessScore,TargetRole,JoinedAt\n';
  const rows = students
    .map(
      (s) =>
        `"${s.name}","${s.email}","${s.department || ''}","${s.college || ''}","${s.batch?.name || ''}",${s.readinessScore},"${s.targetRole || ''}","${s.createdAt.toISOString()}"`
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="students_readiness.csv"');
  res.send(header + rows);
};

/**
 * Analytics: batch readiness distribution (for charts).
 */
exports.getAnalytics = async (req, res) => {
  const filter = { role: 'student', isActive: true };
  if (req.user.managedBatches?.length) filter.batch = { $in: req.user.managedBatches };

  const students = await User.find(filter).select('readinessScore department batch').populate('batch', 'name year department');

  const scoreDistribution = { '0-25': 0, '26-50': 0, '51-75': 0, '76-100': 0 };
  students.forEach(({ readinessScore: s }) => {
    if (s <= 25) scoreDistribution['0-25']++;
    else if (s <= 50) scoreDistribution['26-50']++;
    else if (s <= 75) scoreDistribution['51-75']++;
    else scoreDistribution['76-100']++;
  });

  // Per-department avg
  const deptMap = {};
  students.forEach(({ department, readinessScore }) => {
    const d = department || 'Unknown';
    if (!deptMap[d]) deptMap[d] = { total: 0, count: 0 };
    deptMap[d].total += readinessScore;
    deptMap[d].count += 1;
  });
  const byDepartment = Object.entries(deptMap).map(([dept, { total, count }]) => ({
    department: dept,
    avgScore: Math.round(total / count),
    count,
  }));

  return success(res, { scoreDistribution, byDepartment, totalStudents: students.length });
};
