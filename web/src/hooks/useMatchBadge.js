/**
 * Polls the latest resume's match count above a threshold.
 * Returns { badgeCount, clearBadge }.
 *
 * Uses localStorage to remember which matches have been "seen"
 * so the count only shows genuinely new high-score matches.
 */
import { useState, useEffect, useCallback } from 'react';
import { resumeApi, matchApi } from '../services/api';

const THRESHOLD = 70;
const SEEN_KEY  = 'cl_seen_matches';
const POLL_MS   = 60_000; // re-check every 60 s

const getSeenIds = () => {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); }
  catch { return new Set(); }
};
const saveSeenIds = (set) =>
  localStorage.setItem(SEEN_KEY, JSON.stringify([...set]));

export function useMatchBadge() {
  const [badgeCount, setBadgeCount] = useState(0);

  const check = useCallback(async () => {
    try {
      const resumeRes = await resumeApi.list();
      const resumes = resumeRes.data.data?.resumes || [];
      const latest = resumes.find(r => r.analysisStatus === 'done');
      if (!latest) return;

      const matchRes = await matchApi.getForResume(latest._id, {
        minScore: THRESHOLD,
        limit: 50,
      });
      const matches = matchRes.data.data?.matches || [];
      const seen = getSeenIds();
      const unseen = matches.filter(m => !seen.has(m._id));
      setBadgeCount(unseen.length);
    } catch {
      // non-fatal
    }
  }, []);

  const clearBadge = useCallback(() => {
    // mark everything currently visible as seen
    resumeApi.list().then(res => {
      const resumes = res.data.data?.resumes || [];
      const latest = resumes.find(r => r.analysisStatus === 'done');
      if (!latest) return;
      matchApi.getForResume(latest._id, { minScore: THRESHOLD, limit: 50 }).then(mRes => {
        const ids = (mRes.data.data?.matches || []).map(m => m._id);
        const seen = getSeenIds();
        ids.forEach(id => seen.add(id));
        saveSeenIds(seen);
        setBadgeCount(0);
      }).catch(() => {});
    }).catch(() => {});
  }, []);

  useEffect(() => {
    check();
    const id = setInterval(check, POLL_MS);
    return () => clearInterval(id);
  }, [check]);

  return { badgeCount, clearBadge };
}
