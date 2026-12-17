import { countInterviewsThisMonth, countOpenJobs, getEntitlement } from './store'

/** Returns a user-facing reason when the company's plan does not allow one more open job. */
export async function openJobBlockReason(
  userId: string,
  companyId: string,
  excludeJobId?: string
): Promise<string | null> {
  const entitlement = await getEntitlement(userId, 'company')
  if (!entitlement.plan) {
    return 'Your free trial has ended. Choose a plan in Billing to publish jobs again.'
  }
  const limit = entitlement.limits.openJobs
  if (limit === null) return null
  const open = await countOpenJobs(companyId, excludeJobId)
  if (open >= limit) {
    return `Your ${entitlement.plan.name.en} plan allows ${limit} open job${limit === 1 ? '' : 's'}. Close a job or upgrade in Billing.`
  }
  return null
}

/**
 * Returns a user-facing reason when the candidate has used this month's practice
 * interviews. Interviews for a company's job are covered by the company's plan.
 */
export async function interviewBlockReason(userId: string): Promise<string | null> {
  const entitlement = await getEntitlement(userId, 'candidate')
  const limit = entitlement.limits.interviewsPerMonth
  if (limit === null) return null
  let used = 0
  try {
    used = await countInterviewsThisMonth(userId)
  } catch {
    return null
  }
  if (used >= limit) {
    return `You have used your ${limit} free interviews this month. Upgrade to Pro in Billing for unlimited practice.`
  }
  return null
}

/** Company interviewer editing: granted by the plan or individually by the platform admin. */
export async function companyCanCustomizeInterviewer(
  userId: string,
  adminFlag: boolean
): Promise<boolean> {
  if (adminFlag) return true
  const entitlement = await getEntitlement(userId, 'company')
  return entitlement.limits.customInterviewer
}
