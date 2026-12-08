import crypto from 'node:crypto';
import { AgentLog } from '../models/index.js';

/**
 * Computes deterministic SHA-256 hash for an AgentLog entry.
 */
export function computeAgentLogHash({ agent, action, reasoning, metadata, timestamp, prevHash }) {
  const canonical = JSON.stringify({
    agent,
    action,
    reasoning,
    metadata: metadata ?? {},
    timestamp: new Date(timestamp).toISOString(),
    prevHash,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

/**
 * Appends a hash-chained entry to AgentLog.
 */
export async function appendAgentLog({ agent, action, reasoning, metadata = {} }) {
  const latest = await AgentLog.findOne().sort({ timestamp: -1, _id: -1 }).lean();
  const prevHash = latest?.hash || 'GENESIS';
  const timestamp = new Date();
  const hash = computeAgentLogHash({
    agent,
    action,
    reasoning,
    metadata,
    timestamp,
    prevHash,
  });

  return AgentLog.create({
    agent,
    action,
    reasoning,
    metadata,
    timestamp,
    prevHash,
    hash,
  });
}

/**
 * Verifies the integrity of the entire AgentLog hash chain.
 */
export async function verifyAgentLogChain() {
  const entries = await AgentLog.find().sort({ timestamp: 1, _id: 1 }).lean();
  let expectedPrevHash = 'GENESIS';

  for (const entry of entries) {
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        totalEntries: entries.length,
        brokenAtId: entry._id,
        reason: 'prevHash mismatch',
      };
    }

    const expectedHash = computeAgentLogHash({
      agent: entry.agent,
      action: entry.action,
      reasoning: entry.reasoning,
      metadata: entry.metadata,
      timestamp: entry.timestamp,
      prevHash: entry.prevHash,
    });

    if (entry.hash !== expectedHash) {
      return {
        valid: false,
        totalEntries: entries.length,
        brokenAtId: entry._id,
        reason: 'hash mismatch (tampering detected)',
      };
    }

    expectedPrevHash = entry.hash;
  }

  return {
    valid: true,
    totalEntries: entries.length,
  };
}
