import { AppError } from '../middleware/errorHandler.js';
import { Delivery } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listDeliveries(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.user?.role === 'driver') {
      filter.driverId = req.user._id;
    }

    const [items, total] = await Promise.all([
      Delivery.find(filter)
        .populate('orderId', 'totalCostInr status')
        .populate('vehicleId', 'code type status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Delivery.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createDelivery(req, res, next) {
  try {
    const delivery = await Delivery.create(req.body);
    return sendSuccess(res, delivery, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateDeliveryStatus(req, res, next) {
  try {
    const delivery = await Delivery.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!delivery) return next(new AppError('Delivery not found', 404, 'NOT_FOUND'));
    return sendSuccess(res, delivery);
  } catch (err) {
    return next(err);
  }
}

export async function submitProofOfDelivery(req, res, next) {
  try {
    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) return next(new AppError('Delivery not found', 404, 'NOT_FOUND'));

    delivery.status = 'delivered';
    delivery.proofOfDelivery = {
      qrCode: req.body.qrCode || '',
      photoDataUrl: req.body.photoDataUrl || '',
      recipientName: req.body.recipientName,
      deliveredAt: req.body.deliveredAt ? new Date(req.body.deliveredAt) : new Date(),
      syncedFromOffline: Boolean(req.body.syncedFromOffline),
    };
    await delivery.save();

    return sendSuccess(res, delivery);
  } catch (err) {
    return next(err);
  }
}
