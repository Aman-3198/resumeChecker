/**
 * Seed script: creates demo batches, one placement officer, 5 students, and 10 jobs.
 * Run: npm run seed
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Batch = require('../models/Batch');
const Job = require('../models/Job');

const OFFICER = {
  name: 'Dr. Priya Sharma',
  email: 'officer@careerlaunch.dev',
  password: 'Officer@123',
  role: 'placement_officer',
  college: 'Delhi Tech University',
  department: 'Placement Cell',
};

const BATCH = { name: 'CSE 2024', year: 2024, department: 'Computer Science', college: 'Delhi Tech University' };

const STUDENTS = [
  { name: 'Arjun Kapoor', email: 'arjun@careerlaunch.dev', password: 'Student@123', department: 'CSE', targetRole: 'Frontend Developer', readinessScore: 72 },
  { name: 'Meera Nair', email: 'meera@careerlaunch.dev', password: 'Student@123', department: 'CSE', targetRole: 'Data Scientist', readinessScore: 85 },
  { name: 'Rahul Singh', email: 'rahul@careerlaunch.dev', password: 'Student@123', department: 'ECE', targetRole: 'Backend Developer', readinessScore: 45 },
  { name: 'Anjali Verma', email: 'anjali@careerlaunch.dev', password: 'Student@123', department: 'IT', targetRole: 'Full Stack Developer', readinessScore: 60 },
  { name: 'Dev Patel', email: 'dev@careerlaunch.dev', password: 'Student@123', department: 'CSE', targetRole: 'DevOps Engineer', readinessScore: 30 },
];

const JOBS = [
  { title: 'Frontend Developer Intern', company: 'Zomato', location: 'Gurugram', type: 'internship', requiredSkills: ['React', 'JavaScript', 'CSS', 'HTML'], description: 'Build consumer-facing React components for the Zomato web app.', experienceLevel: 'fresher' },
  { title: 'Backend Developer Intern', company: 'Razorpay', location: 'Bengaluru', type: 'internship', requiredSkills: ['Node.js', 'MongoDB', 'REST API', 'JavaScript'], description: 'Build payment APIs and microservices.', experienceLevel: 'fresher' },
  { title: 'Data Science Intern', company: 'Flipkart', location: 'Bengaluru', type: 'internship', requiredSkills: ['Python', 'Pandas', 'Machine Learning', 'SQL'], description: 'Analyse seller data and build prediction models.', experienceLevel: 'fresher' },
  { title: 'Full Stack Developer', company: 'Swiggy', location: 'Bengaluru', type: 'full-time', requiredSkills: ['React', 'Node.js', 'MongoDB', 'AWS'], description: 'End-to-end feature development for Swiggy platform.', experienceLevel: 'junior' },
  { title: 'DevOps Engineer Intern', company: 'Infosys', location: 'Pune', type: 'internship', requiredSkills: ['Docker', 'Kubernetes', 'CI/CD', 'Linux'], description: 'Automate deployment pipelines.', experienceLevel: 'fresher' },
  { title: 'Android Developer Intern', company: 'Paytm', location: 'Noida', type: 'internship', requiredSkills: ['Kotlin', 'Android SDK', 'Firebase', 'REST API'], description: 'Build Android features for Paytm app.', experienceLevel: 'fresher' },
  { title: 'UI/UX Design Intern', company: 'Meesho', location: 'Remote', type: 'internship', requiredSkills: ['Figma', 'Prototyping', 'User Research'], description: 'Design mobile and web UI components.', experienceLevel: 'fresher' },
  { title: 'Machine Learning Engineer', company: 'Juspay', location: 'Bengaluru', type: 'full-time', requiredSkills: ['Python', 'TensorFlow', 'Deep Learning', 'MLOps'], description: 'Build fraud detection ML models.', experienceLevel: 'junior' },
  { title: 'SDE-1 (Java)', company: 'Accenture', location: 'Chennai', type: 'full-time', requiredSkills: ['Java', 'Spring Boot', 'SQL', 'Microservices'], description: 'Java backend development for enterprise clients.', experienceLevel: 'fresher' },
  { title: 'Cloud Engineer Intern', company: 'Wipro', location: 'Hyderabad', type: 'internship', requiredSkills: ['AWS', 'Azure', 'Terraform', 'Python'], description: 'Cloud infrastructure provisioning and automation.', experienceLevel: 'fresher' },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB...');

  // Clean up
  await Promise.all([
    User.deleteMany({ email: { $in: [OFFICER.email, ...STUDENTS.map((s) => s.email)] } }),
    Batch.deleteMany({ name: BATCH.name }),
    Job.deleteMany({ company: { $in: JOBS.map((j) => j.company) } }),
  ]);

  // Create batch
  const batch = await Batch.create(BATCH);
  console.log(`✅ Batch created: ${batch.name}`);

  // Create officer
  const officer = await User.create({ ...OFFICER, managedBatches: [batch._id] });
  batch.placementOfficer = officer._id;
  await batch.save();
  console.log(`✅ Officer created: ${officer.email}`);

  // Create students
  const students = await User.create(
    STUDENTS.map((s) => ({ ...s, role: 'student', batch: batch._id, college: BATCH.college }))
  );
  console.log(`✅ ${students.length} students created`);

  // Create jobs
  const jobs = await Job.create(JOBS.map((j) => ({ ...j, postedBy: officer._id })));
  console.log(`✅ ${jobs.length} jobs created`);

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 Seed complete!\n');
  console.log('Officer login  → email: officer@careerlaunch.dev  password: Officer@123');
  console.log('Student login  → email: arjun@careerlaunch.dev    password: Student@123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
