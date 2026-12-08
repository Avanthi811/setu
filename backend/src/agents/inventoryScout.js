import { InventoryItem } from '../models/index.js';
import { logAgentDecision } from './eventBus.js';

/**
 * Inventory Scout: detects expiring items, cold-chain breaches, and critical shortages.
 */
export async function runInventoryScout() {
  const soon = new Date(Date.now() + 72 * 60 * 60 * 1000);

  const [expiringCount, coldBreaches, lowStockCount] = await Promise.all([
    InventoryItem.countDocuments({ expiryDate: { $ne: null, $lte: soon } }),
    InventoryItem.countDocuments({
      coldChain: true,
      $expr: { $gt: ['$currentTempC', '$maxTempC'] },
    }),
    InventoryItem.countDocuments({ quantity: { $lt: 20 } }),
  ]);

  if (expiringCount > 0 || coldBreaches > 0 || lowStockCount > 0) {
    await logAgentDecision({
      agent: 'InventoryScout',
      action: 'STOCK_HEALTH_AUDIT',
      reasoning: `Detected ${expiringCount} expiring item(s) (<72h), ${coldBreaches} cold-chain temperature breach(es), and ${lowStockCount} low-stock SKU(s).`,
      metadata: { expiringCount, coldBreaches, lowStockCount },
    });
  }

  return { expiringCount, coldBreaches, lowStockCount };
}
