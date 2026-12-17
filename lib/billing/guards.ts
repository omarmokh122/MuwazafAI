import {
  countCompanyInterviewsThisMonth,
  countJobInterviewAttempts,
  countJobPostsThisMonth,
  countPracticeInterviewsThisMonth,
  getEntitlement,
  jobWasPublished,
} from './store'

/** How many times a candidate may start the same job's interview in one month. */
export const JOB_INTERVIEW_ATTEMPTS_PER_MONTH = 3

/**
 * Returns a user-facing reason when publishing this job would exceed the company's
 * monthly job posts. Reopening a job that was already published is not a new post.
 */
export async function jobPostBlockReason(
  ownerId: string,
  companyId: string,
  jobId?: string
): Promise<string | null> {
  if (jobId && (await jobWasPublished(jobId))) return null
  const entitlement = await getEntitlement(ownerId, 'company')
  if (!entitlement.plan) {
    return 'Your free trial has ended. Choose a plan in Billing to publish jobs again.'
  }
  const limit = entitlement.limits.jobPostsPerMonth
  if (limit === null) return null
  const posted = await countJobPostsThisMonth(companyId, jobId)
  if (posted >= limit) {
    return `Your ${entitlement.plan.name.en} plan includes ${limit} job posts per month, and you have used them all. Upgrade in Billing to post more.`
  }
  return null
}

/** Returns a user-facing reason when the candidate has used this month's practice interviews. */
export async function practiceInterviewBlockReason(userId: string): Promise<string | null> {
  const entitlement = await getEntitlement(userId, 'candidate')
  const limit = entitlement.limits.practiceInterviewsPerMonth
  if (limit === null) return null
  const used = await countPracticeInterviewsThisMonth(userId)
  if (used >= limit) {
    return `You have used your ${limit} free practice interviews this month. Upgrade to Pro in Billing for unlimited practice.`
  }
  return null
}

/**
 * Returns a user-facing reason when an applicant cannot start this job's interview:
 * too many attempts, or the hiring company has used its monthly interviews.
 */
export async function jobInterviewBlockReason(input: {
  candidateId: string
  jobId: string
  companyId: string
  companyOwnerId: string
}): Promise<string | null> {
  const attempts = await countJobInterviewAttempts(input.candidateId, input.jobId)
  if (attempts >= JOB_INTERVIEW_ATTEMPTS_PER_MONTH) {
    return `You have started this interview ${JOB_INTERVIEW_ATTEMPTS_PER_MONTH} times this month. Your latest report has been shared with the company.`
  }
  // A candidate who already interviewed for this job does not use more of the quota.
  if (attempts > 0) return null

  const entitlement = await getEntitlement(input.companyOwnerId, 'company')
  const limit = entitlement.plan ? entitlement.limits.companyInterviewsPerMonth : 0
  if (limit === null) return null
  const used = await countCompanyInterviewsThisMonth(input.companyId)
  if (used >= limit) {
    return 'Interviews for this company are paused for the rest of the month. Your application has still been received.'
  }
  return null
}

/** Naming and configuring the interviewer: granted by the plan or by the platform admin. */
export async function companyCanBrandInterviewer(ownerId: string, adminFlag: boolean): Promise<boolean> {
  if (adminFlag) return true
  const entitlement = await getEntitlement(ownerId, 'company')
  return entitlement.limits.brandInterviewer
}

/** Editing the full interviewer workflow: granted by the plan or by the platform admin. */
export async function companyCanCustomizeInterviewer(
  ownerId: string,
  adminFlag: boolean
): Promise<boolean> {
  if (adminFlag) return true
  const entitlement = await getEntitlement(ownerId, 'company')
  return entitlement.limits.customInterviewer
}
