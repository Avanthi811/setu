import { AppError } from '../middleware/errorHandler.js';
import { InventoryItem } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listInventory(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.supplierId) filter.supplierId = req.query.supplierId;
    if (req.query.coldChain !== undefined) filter.coldChain = req.query.coldChain === 'true';
    if (req.query.expiringSoon === 'true') {
      const soon = new Date(Date.now() + 72 * 60 * 60 * 1000);
      filter.expiryDate = { $ne: null, $lte: soon };
    }

    const [items, total] = await Promise.all([
      InventoryItem.find(filter)
        .populate('supplierId', 'name isOnline')
        .sort({ quantity: 1 })
        .skip(skip)
        .limit(limit),
      InventoryItem.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createInventoryItem(req, res, next) {
  try {
    const item = await InventoryItem.create(req.body);
    return sendSuccess(res, item, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateInventoryItem(req, res, next) {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) return next(new AppError('Inventory item not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}
