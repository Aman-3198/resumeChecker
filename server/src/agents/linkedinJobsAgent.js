/** Pulls normalized job data from an authorized LinkedIn partner feed. */
const Job = require('../models/Job');

let running = false;

async function syncLinkedInJobs() {
  const feedUrl = process.env.LINKEDIN_JOBS_FEED_URL;
  const token = process.env.LINKEDIN_SYNC_TOKEN;
  if (!feedUrl || !token || running) return { skipped: true };
  running = true;
  try {
    const response = await fetch(feedUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`LinkedIn partner feed returned ${response.status}`);
    const payload = await response.json();
    const listings = payload.jobs;
    if (!Array.isArray(listings) || listings.length > 1000) throw new Error('LinkedIn feed must return a jobs array (max 1000)');

    const now = new Date();
    let synced = 0;
    for (const listing of listings) {
      if (!listing?.id || !listing?.title || !listing?.company || !listing?.url) continue;
      let url;
      try { url = new URL(listing.url); } catch (_) { continue; }
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      const set = {
        title: String(listing.title).slice(0, 200),
        company: String(listing.company).slice(0, 200),
        location: String(listing.location || '').slice(0, 200),
        description: String(listing.description || '').slice(0, 5000),
        requirements: Array.isArray(listing.requirements) ? listing.requirements.slice(0, 20).map(String) : [],
        requiredSkills: Array.isArray(listing.requiredSkills) ? listing.requiredSkills.slice(0, 30).map(String) : [],
        niceToHaveSkills: Array.isArray(listing.niceToHaveSkills) ? listing.niceToHaveSkills.slice(0, 20).map(String) : [],
        applicationUrl: url.href,
        sourceUrl: url.href,
        source: 'linkedin',
        sourceJobId: String(listing.id).slice(0, 200),
        sourcePostedAt: listing.postedAt ? new Date(listing.postedAt) : undefined,
        lastSyncedAt: now,
        type: ['internship', 'full-time', 'part-time', 'contract'].includes(listing.type) ? listing.type : 'full-time',
        experienceLevel: ['fresher', 'junior', 'mid', 'senior'].includes(listing.experienceLevel) ? listing.experienceLevel : 'fresher',
        isActive: true,
      };
      await Job.updateOne({ source: 'linkedin', sourceJobId: set.sourceJobId }, { $set: set, $setOnInsert: { createdAt: now } }, { upsert: true, runValidators: true });
      synced += 1;
    }
    await Job.updateMany({ source: 'linkedin', isActive: true, lastSyncedAt: { $lt: now } }, { $set: { isActive: false } });
    console.info(`[LinkedInJobsAgent] Synced ${synced} listings`);
    return { synced };
  } finally {
    running = false;
  }
}

function startLinkedInJobsAgent() {
  if (!process.env.LINKEDIN_JOBS_FEED_URL || !process.env.LINKEDIN_SYNC_TOKEN) {
    console.info('[LinkedInJobsAgent] Disabled; partner feed credentials are not configured');
    return;
  }
  syncLinkedInJobs().catch((err) => console.error('[LinkedInJobsAgent] Initial sync failed:', err.message));
  setInterval(() => syncLinkedInJobs().catch((err) => console.error('[LinkedInJobsAgent] Sync failed:', err.message)), 6 * 60 * 60 * 1000).unref();
}

module.exports = { syncLinkedInJobs, startLinkedInJobsAgent };
