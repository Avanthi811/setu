import { AppError } from '../middleware/errorHandler.js';
import { HazardEvent } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listHazards(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.active !== undefined) filter.active = req.query.active === 'true';
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.type) filter.type = req.query.type;

    const [items, total] = await Promise.all([
      HazardEvent.find(filter).populate('zoneId', 'name code').sort({ createdAt: -1 }).skip(skip).limit(limit),
      HazardEvent.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createHazard(req, res, next) {
  try {
    const hazard = await HazardEvent.create(req.body);
    return sendSuccess(res, hazard, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateHazard(req, res, next) {
  try {
    const hazard = await HazardEvent.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!hazard) return next(new AppError('Hazard event not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, hazard);
  } catch (err) {
    return next(err);
  }
}
