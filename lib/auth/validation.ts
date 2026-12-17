import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Enter your email address.')
  .max(254, 'Email address is too long.')
  .email('Enter a valid email address.')

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.')
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/[0-9]/, 'Password must include at least one number.')

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Enter your full name.')
  .max(100, 'Name is too long.')
  .regex(/^[\p{L}\p{M}' .-]+$/u, 'Name contains unsupported characters.')

const optionalText = (max: number) => z.string().trim().max(max).optional()

export const signupSchema = z
  .object({
    accountType: z.enum(['candidate', 'company']),
    fullName: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    targetRole: optionalText(120),
    field: optionalText(120),
    companyName: optionalText(120),
    companyWebsite: optionalText(200),
    companyLocation: optionalText(120),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })
  .refine((data) => data.accountType !== 'company' || (data.companyName?.length ?? 0) >= 2, {
    path: ['companyName'],
    message: 'Enter your company name.',
  })
  .refine(
    (data) =>
      !data.companyWebsite ||
      /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(data.companyWebsite),
    { path: ['companyWebsite'], message: 'Enter a full URL, like https://example.com.' }
  )

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(72),
})

export const resetRequestSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

export type FieldErrors = Record<string, string>

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !errors[key]) {
      errors[key] = issue.message
    }
  }
  return errors
}
