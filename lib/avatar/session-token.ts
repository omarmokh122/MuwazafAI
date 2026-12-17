import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

// Signed, stateless interview sessions.
//
// The browser holds the transcript between turns, so the server signs everything it
// produced (and the job context it used) and only accepts a transcript that matches
// the last signature it issued. A candidate cannot invent interviewer turns, rewrite
// earlier answers, or swap the job description before the evaluation is scored.

export const INTERVIEW_SESSION_TTL_MS = 2 * 60 * 60 * 1000

export type InterviewTurn = { role: 'interviewer' | 'candidate'; text: string }

export type InterviewSessionBinding = {
  /** Who the session belongs to: a user id, or a demo marker. */
  subject: string
  jobId: string | null
  role: string
  jobDescription: string | null
}

type TokenPayload = {
  v: 1
  iat: number
  digest: string
}

function sessionSecret(): string | null {
  const configured =
    process.env.AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GEMINI_API_KEY

  if (configured) return configured
  return process.env.NODE_ENV === 'production'
    ? null
    : 'muwaazaf-development-only-interview-secret'
}

function signingKey(): Buffer | null {
  const secret = sessionSecret()
  if (!secret) return null
  return createHash('sha256').update(`muwaazaf.interview.v1:${secret}`).digest()
}

export function isInterviewSessionSigningConfigured(): boolean {
  return sessionSecret() !== null
}

function digestSession(binding: InterviewSessionBinding, transcript: InterviewTurn[]): string {
  // JSON arrays keep field boundaries unambiguous, so no two sessions share a digest input.
  const canonical = JSON.stringify([
    binding.subject,
    binding.jobId,
    binding.role,
    binding.jobDescription,
    transcript.map((turn) => [turn.role, turn.text]),
  ])
  return createHash('sha256').update(canonical).digest('base64url')
}

function sign(key: Buffer, body: string): string {
  return createHmac('sha256', key).update(body).digest('base64url')
}

export function issueInterviewSessionToken(
  binding: InterviewSessionBinding,
  transcript: InterviewTurn[],
  now = Date.now()
): string {
  const key = signingKey()
  if (!key) throw new Error('Interview session signing is not configured.')

  const payload: TokenPayload = { v: 1, iat: now, digest: digestSession(binding, transcript) }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(key, body)}`
}

export function verifyInterviewSessionToken(
  token: string | undefined,
  binding: InterviewSessionBinding,
  transcript: InterviewTurn[],
  now = Date.now()
): boolean {
  const key = signingKey()
  if (!key || !token) return false

  const [body, signature, extra] = token.split('.')
  if (!body || !signature || extra !== undefined) return false

  const expected = Buffer.from(sign(key, body))
  const provided = Buffer.from(signature)
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return false

  let payload: TokenPayload
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload
  } catch {
    return false
  }

  if (payload.v !== 1 || typeof payload.iat !== 'number' || typeof payload.digest !== 'string') {
    return false
  }
  if (payload.iat > now + 60_000 || now - payload.iat > INTERVIEW_SESSION_TTL_MS) return false

  const digest = Buffer.from(digestSession(binding, transcript))
  const signed = Buffer.from(payload.digest)
  return digest.length === signed.length && timingSafeEqual(digest, signed)
}
