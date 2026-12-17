import { z } from 'zod'

const text = (max: number, min = 1) => z.string().trim().min(min).max(max)

export const avatarTurnSchema = z
  .object({
    mode: z.enum(['start', 'reply', 'evaluate']),
    role: text(120).optional(),
    jobId: z.string().uuid().optional(),
    jobDescription: z.string().trim().max(8_000).optional(),
    sessionToken: z.string().max(1_000).optional(),
    transcript: z
      .array(
        z
          .object({
            role: z.enum(['interviewer', 'candidate']),
            text: text(4000),
          })
          .strict()
      )
      .max(30)
      .default([]),
  })
  .strict()

export type AvatarTurn = z.infer<typeof avatarTurnSchema>

export type AvatarCriterion = {
  label: string
  score: number
  note?: string
}

export type AvatarEvaluation = {
  score: number
  verdict: string
  strengths: string[]
  improvements: string[]
  summary: string
  criteria: AvatarCriterion[]
}

export const avatarEvaluationSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  verdict: z.string().trim().min(1).max(200),
  strengths: z.array(z.string().trim().min(1).max(400)).max(6),
  improvements: z.array(z.string().trim().min(1).max(400)).max(6),
  summary: z.string().trim().min(1).max(2000),
  criteria: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        score: z.coerce.number().min(0).max(100),
        note: z.string().trim().max(300).optional(),
      })
    )
    .max(6)
    .default([]),
})
