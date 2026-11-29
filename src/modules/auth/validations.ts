import { z } from "zod"

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().min(1).max(120),
  email: z.email().trim().max(255),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  password: z.string().min(8).max(72),
})

export const loginSchema = z.object({
  email: z.email().trim().max(255),
  password: z.string().min(1).max(72),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
