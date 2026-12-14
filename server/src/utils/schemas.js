/**
 * Zod schemas for all request bodies.
 * Import these in routes or controllers for validate() middleware.
 */
const { z } = require('zod');

// ── Auth ──────────────────────────────────────────────────────────────────────
const RegisterSchema = z.object({
  name:       z.string().min(2).max(100).trim(),
  email:      z.string().email().toLowerCase(),
  password:   z.string().min(8).max(128),
  role:       z.enum(['student', 'placement_officer']).default('student'),
  department: z.string().max(100).trim().optional(),
  college:    z.string().max(200).trim().optional(),
  phone:      z.string().max(20).trim().optional(),
  batchId:    z.string().optional(),
  targetRole: z.string().max(100).trim().optional(),
});

const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

// ── Jobs ──────────────────────────────────────────────────────────────────────
const CreateJobSchema = z.object({
  title:            z.string().min(2).max(200).trim(),
  company:          z.string().min(1).max(200).trim(),
  location:         z.string().max(200).trim().optional(),
  type:             z.enum(['internship', 'full-time', 'part-time', 'contract']).default('internship'),
  description:      z.string().max(5000).trim().optional(),
  requirements:     z.array(z.string().max(500)).max(20).optional(),
  requiredSkills:   z.array(z.string().max(100).trim()).max(30).default([]),
  niceToHaveSkills: z.array(z.string().max(100).trim()).max(20).optional(),
  applicationUrl:   z.string().url().optional().or(z.literal('')),
  deadline:         z.string().datetime().optional(),
  experienceLevel:  z.enum(['fresher', 'junior', 'mid', 'senior']).default('fresher'),
  salaryRange: z.object({
    min:      z.number().nonnegative().optional(),
    max:      z.number().nonnegative().optional(),
    currency: z.string().default('INR'),
  }).optional(),
});

const UpdateJobSchema = CreateJobSchema.partial();

// ── Applications ──────────────────────────────────────────────────────────────
const CreateApplicationSchema = z.object({
  jobId:    z.string().min(1),
  resumeId: z.string().optional(),
  status:   z.enum(['saved', 'applied', 'interview', 'offer', 'rejected']).default('saved'),
});

const UpdateApplicationSchema = z.object({
  status:    z.enum(['saved', 'applied', 'interview', 'offer', 'rejected']).optional(),
  notes:     z.string().max(2000).trim().optional(),
  sortOrder: z.number().int().optional(),
  interviewDate: z.string().datetime().optional(),
});

// ── Interviews ────────────────────────────────────────────────────────────────
const StartInterviewSchema = z.object({
  targetRole:   z.string().min(1).max(200).trim(),
  resumeId:     z.string().optional(),
  mode:         z.enum(['voice', 'text', 'video']).default('text'),
  numQuestions: z.number().int().min(3).max(10).default(5),
});

const SubmitAnswerSchema = z.object({
  questionIndex: z.number().int().min(0),
  answer:        z.string().min(1).max(5000).trim(),
});

// ── Documents ─────────────────────────────────────────────────────────────────
const GenerateCoverLetterSchema = z.object({
  resumeId: z.string().min(1),
  jobId:    z.string().optional(),
  tone:     z.enum(['professional', 'enthusiastic', 'concise']).default('professional'),
});

const GenerateLinkedInSchema = z.object({
  resumeId: z.string().min(1),
  tone:     z.enum(['professional', 'enthusiastic', 'concise']).default('professional'),
});

// ── Notifications ─────────────────────────────────────────────────────────────
const RegisterTokenSchema = z.object({
  token:    z.string().min(10).max(500),
  platform: z.enum(['android', 'ios', 'web']).default('android'),
});

module.exports = {
  RegisterSchema,
  LoginSchema,
  CreateJobSchema,
  UpdateJobSchema,
  CreateApplicationSchema,
  UpdateApplicationSchema,
  StartInterviewSchema,
  SubmitAnswerSchema,
  GenerateCoverLetterSchema,
  GenerateLinkedInSchema,
  RegisterTokenSchema,
};
