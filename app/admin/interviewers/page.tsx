import { InterviewerAssignments } from '@/components/admin/interviewer-assignments'

export const dynamic = 'force-dynamic'

export default function AdminInterviewersPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          Company interviewers
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Workflow assignments</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
          Assign one of your saved Agent Studio workflows to each hiring partner. The company gets
          its own copy for candidates applying to its roles. Use the toggles to pause live
          interviews or enable the company workspace to edit the workflow.
        </p>
      </div>

      <InterviewerAssignments />
    </div>
  )
}
