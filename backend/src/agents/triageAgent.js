import { NeedRequest } from '../models/index.js';
import { computeTriageScore } from '../services/triage.service.js';
import { logAgentDecision } from './eventBus.js';

/**
 * Triage Agent: scores pending need requests by vulnerability and wait time.
 */
export async function runTriageAgent() {
  const pending = await NeedRequest.find({ status: 'pending' });
  let triaged = 0;

  for (const need of pending) {
    need.priorityScore = computeTriageScore(need);
    need.status = 'triaged';
    await need.save();
    triaged += 1;
  }

  if (triaged > 0) {
    await logAgentDecision({
      agent: 'TriageAgent',
      action: 'NEEDS_TRIAGED',
      reasoning: `Scored and prioritized ${triaged} pending need request(s) by vulnerability and isolation.`,
      metadata: { triaged },
    });
  }

  return { triaged };
}
