import { getLatestSummary, runSwarmCycle } from '../agents/orchestrator.js';
import { AgentLog } from '../models/index.js';
import { verifyAgentLogChain } from '../services/hashChain.service.js';
import { parsePagination, sendPaginated, sendSuccess } from '../utils/apiResponse.js';

export async function listAgentLogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.agent) filter.agent = req.query.agent;

    const [items, total] = await Promise.all([
      AgentLog.find(filter).sort({ timestamp: -1, _id: -1 }).skip(skip).limit(limit),
      AgentLog.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function verifyChain(_req, res, next) {
  try {
    const result = await verifyAgentLogChain();
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function triggerCycle(_req, res, next) {
  try {
    const result = await runSwarmCycle();
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export function getSummary(_req, res) {
  return sendSuccess(res, getLatestSummary());
}
