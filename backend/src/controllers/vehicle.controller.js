import { AppError } from '../middleware/errorHandler.js';
import { Vehicle } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listVehicles(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;

    const [items, total] = await Promise.all([
      Vehicle.find(filter).populate('driverId', 'name email').sort({ code: 1 }).skip(skip).limit(limit),
      Vehicle.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.create(req.body);
    return sendSuccess(res, vehicle, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastPingAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!vehicle) return next(new AppError('Vehicle not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, vehicle);
  } catch (err) {
    return next(err);
  }
}
