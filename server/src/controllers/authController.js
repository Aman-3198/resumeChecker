const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const Batch = require('../models/Batch');
const { success, error } = require('../utils/apiResponse');

const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['student', 'placement_officer']).optional().default('student'),
  department: z.string().optional(),
  college: z.string().optional(),
  phone: z.string().optional(),
  batchId: z.string().optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

exports.register = async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 'Validation error', 400, parsed.error.errors);
  }
  const { name, email, password, role, department, college, phone, batchId } = parsed.data;

  const existing = await User.findOne({ email });
  if (existing) return error(res, 'Email already registered', 409);

  const userData = { name, email, password, role, department, college, phone };

  if (batchId) {
    const batch = await Batch.findById(batchId);
    if (!batch) return error(res, 'Batch not found', 404);
    userData.batch = batchId;
  }

  const user = await User.create(userData);
  const token = signToken(user._id);

  return success(res, { token, user: user.toSafeObject() }, 'Registration successful', 201);
};

exports.login = async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) return error(res, 'Validation error', 400, parsed.error.errors);

  const { email, password } = parsed.data;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return error(res, 'Invalid credentials', 401);
  }
  if (!user.isActive) return error(res, 'Account deactivated', 403);

  const token = signToken(user._id);
  return success(res, { token, user: user.toSafeObject() }, 'Login successful');
};

exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).populate('batch');
  return success(res, user.toSafeObject());
};

exports.updateProfile = async (req, res) => {
  const allowedFields = ['name', 'department', 'college', 'phone', 'targetRole'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  return success(res, user.toSafeObject(), 'Profile updated');
};
