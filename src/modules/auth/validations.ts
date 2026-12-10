import { z } from "zod"

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().min(1).max(120),
  email: z.email().trim().max(255),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  password: z.string().min(8).max(72),
})

// Nom d'utilisateur : minuscules, chiffres, point, tiret et tiret bas. Sans « @ », pour ne jamais être pris pour un e-mail.
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/

// L'identifiant est un e-mail ou un nom d'utilisateur.
export const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(255),
  password: z.string().min(1).max(72),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
