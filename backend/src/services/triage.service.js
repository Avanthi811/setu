/**
 * Computes a deterministic triage priority score (0-100) from vulnerability & wait factors.
 * @param {object} need
 */
export function computeTriageScore(need) {
  const peopleCount = Math.max(1, Number(need.peopleCount) || 1);
  const vul = need.vulnerabilities || {};
  const childrenCount = Math.max(0, Number(vul.childrenCount) || 0);
  const elderlyCount = Math.max(0, Number(vul.elderlyCount) || 0);
  const medicalUrgent = Boolean(vul.medicalUrgent);
  const isolated = Boolean(vul.isolated);

  const createdAt = need.createdAt ? new Date(need.createdAt).getTime() : Date.now();
  const waitMinutes = Math.max(0, (Date.now() - createdAt) / 60000);

  const peopleScore = Math.min(20, Math.round((peopleCount / 200) * 20));
  const childrenScore = Math.min(15, childrenCount * 2);
  const elderlyScore = Math.min(15, elderlyCount * 2);
  const medicalScore = medicalUrgent ? 25 : 0;
  const isolationScore = isolated ? 15 : 0;
  const waitScore = Math.min(10, Math.round(waitMinutes / 30));

  return Math.min(
    100,
    peopleScore + childrenScore + elderlyScore + medicalScore + isolationScore + waitScore
  );
}
