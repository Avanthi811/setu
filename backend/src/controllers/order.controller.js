import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { Order } from '../models/index.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listOrders(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.requiresApproval !== undefined) {
      filter.requiresApproval = req.query.requiresApproval === 'true';
    }
    if (req.query.supplierId) filter.supplierId = req.query.supplierId;

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate('supplierId', 'name')
        .populate('zoneId', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createOrder(req, res, next) {
  try {
    const totalCostInr = req.body.items.reduce(
      (sum, item) => sum + item.quantity * item.unitCostInr,
      0
    );
    const requiresApproval = totalCostInr > env.APPROVAL_THRESHOLD_INR;

    const order = await Order.create({
      ...req.body,
      totalCostInr,
      requiresApproval,
      status: requiresApproval ? 'pending_approval' : 'approved',
      createdByAgent: false,
    });

    return sendSuccess(res, order, 201);
  } catch (err) {
    return next(err);
  }
}

export async function approveOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return next(new AppError('Order not found', 404, 'NOT_FOUND'));

    if (order.status !== 'pending_approval') {
      return next(new AppError('Order is not awaiting approval', 400, 'INVALID_ORDER_STATE'));
    }

    order.status = 'approved';
    order.approvedBy = req.user._id;
    order.approvedAt = new Date();
    await order.save();

    return sendSuccess(res, order);
  } catch (err) {
    return next(err);
  }
}

export async function rejectOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return next(new AppError('Order not found', 404, 'NOT_FOUND'));

    if (order.status !== 'pending_approval') {
      return next(new AppError('Order is not awaiting approval', 400, 'INVALID_ORDER_STATE'));
    }

    order.status = 'rejected';
    order.rejectionReason = req.body.reason || 'Rejected by coordinator';
    await order.save();

    return sendSuccess(res, order);
  } catch (err) {
    return next(err);
  }
}
