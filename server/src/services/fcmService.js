/**
 * Firebase Cloud Messaging service.
 *
 * In development (FIREBASE_PROJECT_ID not set) every send is a no-op that
 * logs to the console instead of hitting FCM — so the server boots fine
 * without real Firebase credentials.
 */

let admin = null;

const initFirebase = () => {
  if (admin) return admin;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId || projectId === 'your_firebase_project_id') {
    console.warn('[FCM] Firebase credentials not configured — push notifications are mocked.');
    return null;
  }

  try {
    admin = require('firebase-admin');
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          // The private key env-var contains literal \n characters; replace them.
          privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
        }),
      });
    }
    console.log('[FCM] Firebase Admin initialised.');
    return admin;
  } catch (err) {
    console.error('[FCM] Init failed:', err.message);
    return null;
  }
};

/**
 * Send a notification to a single FCM registration token.
 * Returns true on success, false on failure (never throws).
 */
const sendToToken = async (token, { title, body, data = {} }) => {
  const fb = initFirebase();
  if (!fb) {
    console.log(`[FCM mock] → token=${token.slice(0, 20)}… title="${title}" body="${body}"`);
    return true;
  }

  try {
    await fb.messaging().send({
      token,
      notification: { title, body },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
      android: { priority: 'high', notification: { channelId: 'careerlaunch_alerts' } },
      apns: { payload: { aps: { sound: 'default' } } },
    });
    return true;
  } catch (err) {
    // Token invalid/expired — caller should deactivate it
    console.warn(`[FCM] Send failed for token ${token.slice(0, 20)}…: ${err.message}`);
    return false;
  }
};

/**
 * Broadcast the same notification to all active device tokens for a user.
 * Automatically deactivates tokens that FCM reports as invalid.
 */
const notifyUser = async (userId, payload) => {
  const DeviceToken = require('../models/DeviceToken');
  const tokens = await DeviceToken.find({ user: userId, isActive: true });
  if (!tokens.length) return;

  const results = await Promise.allSettled(
    tokens.map((t) => sendToToken(t.token, payload).then((ok) => ({ ok, doc: t })))
  );

  // Deactivate dead tokens
  for (const r of results) {
    if (r.status === 'fulfilled' && !r.value.ok) {
      await r.value.doc.updateOne({ isActive: false });
    }
  }
};

/**
 * Send job-match alerts for all matches that exceed the threshold and
 * haven't had a notification sent yet.
 *
 * Called from resumeController after the Matcher Agent finishes.
 */
const MATCH_ALERT_THRESHOLD = 70;

const sendMatchAlerts = async (userId, resumeId) => {
  const Match = require('../models/Match');
  const User = require('../models/User');

  const user = await User.findById(userId).select('name');
  if (!user) return;

  const newMatches = await Match.find({
    user: userId,
    resume: resumeId,
    score: { $gte: MATCH_ALERT_THRESHOLD },
    notificationSent: false,
  }).populate('job', 'title company');

  if (!newMatches.length) return;

  for (const match of newMatches) {
    const title = `🎯 ${match.score}% match — ${match.job?.title}`;
    const body = `${match.job?.company} looks like a great fit, ${user.name}! Tap to apply.`;

    await notifyUser(userId, {
      title,
      body,
      data: {
        type: 'job_match',
        jobId: match.job?._id?.toString() || '',
        matchId: match._id.toString(),
        score: String(match.score),
      },
    });

    match.notificationSent = true;
    await match.save();
  }

  console.log(`[FCM] Sent ${newMatches.length} match alert(s) for user ${userId}`);
};

module.exports = { sendToToken, notifyUser, sendMatchAlerts, MATCH_ALERT_THRESHOLD };
