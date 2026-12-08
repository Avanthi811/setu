import { env } from '../config/env.js';
import { InventoryItem, NeedRequest, Notification, Order, Supplier } from '../models/index.js';
import { broadcastEvent, logAgentDecision } from './eventBus.js';

/**
 * Procurement Agent: creates supplier orders for triaged needs, enforcing APPROVAL_THRESHOLD_INR.
 */
export async function runProcurementAgent() {
  const triagedNeeds = await NeedRequest.find({ status: 'triaged' })
    .sort({ priorityScore: -1 })
    .limit(5);

  let ordersCreated = 0;

  for (const need of triagedNeeds) {
    const existingOrder = await Order.findOne({ needRequestId: need._id });
    if (existingOrder) continue;

    const firstItem = need.items[0];
    if (!firstItem) continue;

    const suppliers = await Supplier.find({ isOnline: true }).lean();
    if (!suppliers.length) continue;

    const supplier = suppliers[0];
    const stock = await InventoryItem.findOne({
      supplierId: supplier._id,
      category: firstItem.category,
      quantity: { $gte: 1 },
    });

    const unitCostInr = stock?.unitCostInr ?? 100;
    const totalCostInr = firstItem.quantity * unitCostInr;
    const requiresApproval = totalCostInr > env.APPROVAL_THRESHOLD_INR;

    const order = await Order.create({
      needRequestId: need._id,
      supplierId: supplier._id,
      zoneId: need.zoneId,
      items: [
        {
          inventoryItemId: stock?._id,
          name: stock?.name || firstItem.name,
          category: firstItem.category,
          quantity: firstItem.quantity,
          unit: firstItem.unit,
          unitCostInr,
        },
      ],
      totalCostInr,
      requiresApproval,
      status: requiresApproval ? 'pending_approval' : 'approved',
      createdByAgent: true,
    });

    need.status = 'assigned';
    await need.save();
    ordersCreated += 1;

    if (requiresApproval) {
      await Notification.create({
        role: 'coordinator',
        severity: 'warning',
        title: 'Coordinator approval required',
        message: `Order ${order._id} totaling INR ${totalCostInr} exceeds threshold (${env.APPROVAL_THRESHOLD_INR}).`,
      });
    }

    await logAgentDecision({
      agent: 'ProcurementAgent',
      action: requiresApproval ? 'ORDER_PENDING_APPROVAL' : 'ORDER_AUTO_APPROVED',
      reasoning: `Matched need "${need.requesterName}" to ${supplier.name} for INR ${totalCostInr}. ${
        requiresApproval ? 'Flagged for human-in-the-loop approval.' : 'Auto-approved below threshold.'
      }`,
      metadata: { orderId: order._id, totalCostInr, requiresApproval },
    });
  }

  if (ordersCreated > 0) {
    broadcastEvent('order:created', { count: ordersCreated });
  }

  return { ordersCreated };
}
