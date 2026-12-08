import { AppError } from '../middleware/errorHandler.js';
import { Notification } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listNotifications(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {
      $or: [{ userId: req.user._id }, { role: req.user.role }, { role: 'all' }],
    };

    const [items, total] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true }
    );
    if (!notification) return next(new AppError('Notification not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, notification);
  } catch (err) {
    return next(err);
  }
}
