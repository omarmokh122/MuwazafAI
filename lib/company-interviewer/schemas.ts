import { z } from 'zod'
import { studioWorkflowSchema } from '@/lib/studio/schemas'

const companyId = z.string().uuid()

export const adminInterviewerActionSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('assign'),
      companyId,
      workflowId: z.string().trim().min(1).max(80),
      name: z.string().trim().min(2).max(80).optional(),
      tagline: z.string().trim().max(160).optional(),
      enabled: z.boolean().optional(),
      companyCanEdit: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('flags'),
      companyId,
      enabled: z.boolean().optional(),
      companyCanEdit: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('unassign'),
      companyId,
    })
    .strict(),
])

export const companyInterviewerCreateSchema = z
  .object({ action: z.literal('create_from_template') })
  .strict()

export const companyInterviewerSaveSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    tagline: z.string().trim().max(160).optional(),
    workflow: studioWorkflowSchema,
  })
  .strict()
