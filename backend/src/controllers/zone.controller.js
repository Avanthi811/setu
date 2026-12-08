import { AppError } from '../middleware/errorHandler.js';
import { Zone } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listZones(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.riskLevel) filter.riskLevel = req.query.riskLevel;

    const [items, total] = await Promise.all([
      Zone.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Zone.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getZone(req, res, next) {
  try {
    const zone = await Zone.findById(req.params.id);
    if (!zone) return next(new AppError('Zone not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, zone);
  } catch (err) {
    return next(err);
  }
}

export async function createZone(req, res, next) {
  try {
    const zone = await Zone.create(req.body);
    return sendSuccess(res, zone, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateZone(req, res, next) {
  try {
    const zone = await Zone.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!zone) return next(new AppError('Zone not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, zone);
  } catch (err) {
    return next(err);
  }
}
