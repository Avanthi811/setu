import { AppError } from '../middleware/errorHandler.js';
import { Supplier } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listSuppliers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.isOnline !== undefined) filter.isOnline = req.query.isOnline === 'true';
    if (req.query.category) filter.categories = req.query.category;

    const [items, total] = await Promise.all([
      Supplier.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Supplier.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createSupplier(req, res, next) {
  try {
    const supplier = await Supplier.create(req.body);
    return sendSuccess(res, supplier, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!supplier) return next(new AppError('Supplier not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, supplier);
  } catch (err) {
    return next(err);
  }
}
