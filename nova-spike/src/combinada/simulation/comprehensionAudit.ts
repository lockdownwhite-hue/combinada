import { auditFinalConvergence } from './finalConvergenceAudit';

export const auditComprehension = (runs = 400) => auditFinalConvergence(Math.min(400, Math.max(1, runs)));

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/comprehensionAudit.ts')) {
  console.log(JSON.stringify(auditComprehension(Number(process.argv[2] ?? 400)), null, 2));
}
