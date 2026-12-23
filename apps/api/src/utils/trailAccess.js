import { getTrail } from '../services/trail.service.js';

export async function getAccessibleTrail(idOrSlug, req) {
  try {
    return await getTrail(idOrSlug);
  } catch (error) {
    if (!req.userId) throw error;
    const candidate = await getTrail(idOrSlug, { includeUnpublished: true });
    const ownerId = String(candidate.createdBy?._id || candidate.createdBy);
    if (ownerId !== req.userId && req.user?.role !== 'admin') throw error;
    return candidate;
  }
}
