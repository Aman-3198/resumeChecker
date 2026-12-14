const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['student', 'placement_officer', 'admin'], default: 'student' },
    // Student-specific
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    department: { type: String, trim: true },
    college: { type: String, trim: true },
    phone: { type: String, trim: true },
    targetRole: { type: String, trim: true },
    // Placement officer
    managedBatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }],
    // Push notifications
    deviceTokens: [{ type: String }],
    // Readiness cache (computed, updated after each activity)
    readinessScore: { type: Number, default: 0, min: 0, max: 100 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
