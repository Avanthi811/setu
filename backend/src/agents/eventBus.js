import { EventEmitter } from 'node:events';
import { logger } from '../config/logger.js';
import { appendAgentLog } from '../services/hashChain.service.js';

export const swarmBus = new EventEmitter();

let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function broadcastEvent(event, payload) {
  swarmBus.emit(event, payload);
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
}

/**
 * Logs an agent decision to the hash-chained AgentLog and broadcasts it via Socket.io.
 */
export async function logAgentDecision({ agent, action, reasoning, metadata = {} }) {
  try {
    const entry = await appendAgentLog({ agent, action, reasoning, metadata });
    broadcastEvent('agent:log', entry);
    return entry;
  } catch (err) {
    logger.warn('Failed to append AgentLog', { agent, action, error: err.message });
    return null;
  }
}
