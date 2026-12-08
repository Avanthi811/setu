import { AppError } from '../middleware/errorHandler.js';
import { NeedRequest } from '../models/index.js';
import { computeTriageScore } from '../services/triage.service.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listNeeds(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.zoneId) filter.zoneId = req.query.zoneId;

    const [items, total] = await Promise.all([
      NeedRequest.find(filter)
        .populate('zoneId', 'name code riskLevel')
        .sort({ priorityScore: -1, createdAt: 1 })
        .skip(skip)
        .limit(limit),
      NeedRequest.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createNeed(req, res, next) {
  try {
    const priorityScore = computeTriageScore(req.body);
    const need = await NeedRequest.create({
      ...req.body,
      priorityScore,
      status: 'triaged',
    });
    return sendSuccess(res, need, 201);
  } catch (err) {
    return next(err);
  }
}

export async function submitPublicSos(req, res, next) {
  try {
    // Honeypot check: bots filling hidden "website" field are rejected
    if (req.body.website && String(req.body.website).trim().length > 0) {
      return next(new AppError('Invalid submission', 400, 'BOT_DETECTED'));
    }

    const payload = { ...req.body };
    delete payload.website;
    const priorityScore = computeTriageScore(payload);
    const need = await NeedRequest.create({
      ...payload,
      priorityScore,
      status: 'pending',
      source: 'sos_public',
    });

    return sendSuccess(res, need, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateNeed(req, res, next) {
  try {
    const existing = await NeedRequest.findById(req.params.id);
    if (!existing) return next(new AppError('Need request not found', 404, 'NOT_FOUND'));

    Object.assign(existing, req.body);
    existing.priorityScore = computeTriageScore(existing);
    await existing.save();

    return sendSuccess(res, existing);
  } catch (err) {
    return next(err);
  }
}
