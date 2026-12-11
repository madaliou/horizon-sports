"use server"

import { revalidatePath } from "next/cache"
import { Prisma } from "@prisma/client"
import { z } from "zod"

import { hashPassword } from "@/lib/auth/password"
import { requirePagePermission, type AuthContext } from "@/lib/auth/session"
import { logger } from "@/lib/logger"
import { prisma } from "@/lib/prisma"
import { ROLES } from "@/modules/auth/permissions"
import { USERNAME_PATTERN } from "@/modules/auth/validations"

type Values = { username: string; phone: string; roles: string[]; status: string }

export type UserFormState = { error: string; values: Values } | { ok: true } | null
export type DeleteState = { error: string } | { ok: true } | null

// Rôles attribuables à la création. « Client » s'obtient par l'inscription publique.
const STAFF_ROLES: string[] = ROLES.filter((role) => role.code !== "CLIENT").map((role) => role.code)

const usernameSchema = z
  .string()
  .regex(
    USERNAME_PATTERN,
    "Le nom d’utilisateur fait de 3 à 40 caractères : lettres, chiffres, point, tiret ou tiret bas, sans espace ni @.",
  )

const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+?\d{8,15}$/, "Saisissez un numéro de téléphone valide, par exemple 90 00 00 00."))

const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit faire au moins 8 caractères.")
  .max(72, "Le mot de passe ne peut pas dépasser 72 caractères.")

// Numéro local à 8 chiffres (Togo) : l'indicatif +228 est facultatif. S'il est saisi, il est retiré,
// pour qu'un même numéro n'existe pas sous deux formes.
const LOCAL_PREFIX = "+228"

function normalizePhone(value: string) {
  const compact = value.replace(/[\s.\-()\u00a0\u202f]/g, "").replace(/^00/, "+")
  if (compact.startsWith(LOCAL_PREFIX) && /^\d{8}$/.test(compact.slice(LOCAL_PREFIX.length))) {
    return compact.slice(LOCAL_PREFIX.length)
  }
  return compact
}

function text(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

function readValues(formData: FormData): Values {
  const roles = formData.getAll("role").filter((value): value is string => typeof value === "string")
  return {
    username: text(formData, "username").trim().toLowerCase(),
    phone: text(formData, "phone").trim(),
    // Le super administrateur a déjà tous les droits : on ne garde que ce rôle.
    roles: roles.includes("SUPER_ADMIN") ? ["SUPER_ADMIN"] : roles,
    status: text(formData, "status") || "ACTIVE",
  }
}

function refresh() {
  revalidatePath("/admin/utilisateurs")
}

// Les numéros plus anciens peuvent être enregistrés avec l'indicatif.
function phoneVariants(phone: string) {
  return [phone, `${LOCAL_PREFIX}${phone}`]
}

export async function createUser(_state: UserFormState, formData: FormData): Promise<UserFormState> {
  const auth = await requirePagePermission("user.manage")
  const values = readValues(formData)
  const fail = (error: string): UserFormState => ({ error, values })

  const password = text(formData, "password")
  if (password !== text(formData, "confirm")) return fail("Les deux mots de passe ne sont pas identiques.")

  const username = usernameSchema.safeParse(values.username)
  if (!username.success) return fail(username.error.issues[0]?.message ?? "Nom d’utilisateur invalide.")
  const phone = phoneSchema.safeParse(values.phone)
  if (!phone.success) return fail(phone.error.issues[0]?.message ?? "Téléphone invalide.")
  const secret = passwordSchema.safeParse(password)
  if (!secret.success) return fail(secret.error.issues[0]?.message ?? "Mot de passe invalide.")
  if (values.roles.length === 0) return fail("Choisissez au moins un rôle.")
  if (values.roles.some((code) => !STAFF_ROLES.includes(code))) return fail("Choisissez un rôle de la liste.")

  // Un administrateur ne peut pas créer un super administrateur : seul un super administrateur le peut.
  if (values.roles.includes("SUPER_ADMIN") && !isSuper(auth)) {
    return fail("Seul un super administrateur peut créer un super administrateur.")
  }

  const [roles, sameUsername, samePhone] = await Promise.all([
    prisma.role.findMany({ where: { code: { in: values.roles } }, select: { id: true } }),
    prisma.user.findUnique({ where: { username: username.data }, select: { id: true } }),
    prisma.user.findFirst({
      where: { phone: { in: phoneVariants(phone.data) }, deletedAt: null },
      select: { id: true },
    }),
  ])
  if (roles.length !== new Set(values.roles).size) return fail("Un rôle n’existe pas encore en base. Lancez le seed des rôles.")
  if (sameUsername) return fail("Ce nom d’utilisateur est déjà pris.")
  if (samePhone) return fail("Un compte utilise déjà ce numéro de téléphone.")

  const passwordHash = await hashPassword(secret.data)

  try {
    await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username: username.data,
          phone: phone.data,
          passwordHash,
          status: "ACTIVE",
          roles: { create: roles.map((role) => ({ roleId: role.id })) },
        },
        select: { id: true },
      })
      await tx.auditLog.create({
        data: { actorId: auth.id, action: "user.create", entityType: "User", entityId: created.id },
      })
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("Ce nom d’utilisateur est déjà pris.")
    }
    logger.exception("user.create.failed", error)
    return fail("Le compte n’a pas pu être créé. Réessayez dans un instant.")
  }

  logger.info("user.created", { actorId: auth.id, roles: values.roles.join(",") })
  refresh()
  return { ok: true }
}

export async function updateUser(_state: UserFormState, formData: FormData): Promise<UserFormState> {
  const auth = await requirePagePermission("user.manage")
  const values = readValues(formData)
  const fail = (error: string): UserFormState => ({ error, values })

  const target = await loadTarget(text(formData, "id"))
  if (!target) return fail("Cet utilisateur n’existe plus.")

  // On ne change ni ses propres rôles ni son propre statut : risque de se verrouiller.
  const isSelf = target.id === auth.id
  const nextRoles = isSelf ? target.roles : values.roles
  const nextStatus = isSelf ? "ACTIVE" : values.status

  if (nextStatus !== "ACTIVE" && nextStatus !== "SUSPENDED") return fail("Choisissez un statut.")
  if (nextRoles.length === 0) return fail("Choisissez au moins un rôle.")
  const allowed = new Set(target.roles.includes("CLIENT") ? [...STAFF_ROLES, "CLIENT"] : STAFF_ROLES)
  if (nextRoles.some((code) => !allowed.has(code))) return fail("Choisissez un rôle de la liste.")

  const blocked = await guard(auth, target, { roles: nextRoles, status: nextStatus })
  if (blocked) return fail(blocked)

  let username: string | null = null
  if (values.username) {
    const parsed = usernameSchema.safeParse(values.username)
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Nom d’utilisateur invalide.")
    username = parsed.data
  } else if (!target.email) {
    return fail("Le nom d’utilisateur est obligatoire : ce compte n’a pas d’e-mail pour se connecter.")
  }

  let phone: string | null = null
  if (values.phone) {
    const parsed = phoneSchema.safeParse(values.phone)
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Téléphone invalide.")
    phone = parsed.data
  } else if (target.phone) {
    return fail("Le téléphone est obligatoire.")
  }

  const password = text(formData, "password")
  let passwordHash: string | undefined
  if (password || text(formData, "confirm")) {
    if (password !== text(formData, "confirm")) return fail("Les deux mots de passe ne sont pas identiques.")
    const secret = passwordSchema.safeParse(password)
    if (!secret.success) return fail(secret.error.issues[0]?.message ?? "Mot de passe invalide.")
    passwordHash = await hashPassword(secret.data)
  }

  const [roles, sameUsername, samePhone] = await Promise.all([
    prisma.role.findMany({ where: { code: { in: nextRoles } }, select: { id: true } }),
    username
      ? prisma.user.findFirst({ where: { username, id: { not: target.id } }, select: { id: true } })
      : Promise.resolve(null),
    phone
      ? prisma.user.findFirst({
          where: { phone: { in: phoneVariants(phone) }, deletedAt: null, id: { not: target.id } },
          select: { id: true },
        })
      : Promise.resolve(null),
  ])
  if (roles.length !== new Set(nextRoles).size) return fail("Un rôle n’existe pas encore en base. Lancez le seed des rôles.")
  if (sameUsername) return fail("Ce nom d’utilisateur est déjà pris.")
  if (samePhone) return fail("Un compte utilise déjà ce numéro de téléphone.")

  const lockOut = nextStatus !== "ACTIVE" || passwordHash !== undefined

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: {
          username,
          phone,
          status: nextStatus,
          ...(passwordHash ? { passwordHash, failedLoginCount: 0, lockedUntil: null } : {}),
        },
      })
      await tx.userRole.deleteMany({ where: { userId: target.id } })
      await tx.userRole.createMany({ data: roles.map((role) => ({ userId: target.id, roleId: role.id })) })
      // Une session ouverte ne doit pas survivre à une suspension ou à un changement de mot de passe.
      if (lockOut) {
        await tx.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: new Date() } })
      }
      await tx.auditLog.create({
        data: {
          actorId: auth.id,
          action: "user.update",
          entityType: "User",
          entityId: target.id,
          metadata: { passwordChanged: passwordHash !== undefined, status: nextStatus, roles: nextRoles },
        },
      })
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("Ce nom d’utilisateur est déjà pris.")
    }
    logger.exception("user.update.failed", error)
    return fail("Les modifications n’ont pas pu être enregistrées. Réessayez dans un instant.")
  }

  logger.info("user.updated", { actorId: auth.id, userId: target.id })
  refresh()
  return { ok: true }
}

export async function deleteUser(_state: DeleteState, formData: FormData): Promise<DeleteState> {
  const auth = await requirePagePermission("user.manage")

  const target = await loadTarget(text(formData, "id"))
  if (!target) return { error: "Cet utilisateur n’existe plus." }
  if (target.id === auth.id) return { error: "Vous ne pouvez pas supprimer votre propre compte." }

  const blocked = await guard(auth, target, { deleting: true })
  if (blocked) return { error: blocked }

  try {
    await prisma.$transaction(async (tx) => {
      // Suppression douce : le compte et son historique restent en base. Le nom d'utilisateur et l'e-mail
      // sont libérés (ils sont uniques) et conservés dans le journal d'audit.
      await tx.user.update({
        where: { id: target.id },
        data: { status: "SUSPENDED", deletedAt: new Date(), username: null, email: null },
      })
      await tx.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.auditLog.create({
        data: {
          actorId: auth.id,
          action: "user.delete",
          entityType: "User",
          entityId: target.id,
          metadata: { username: target.username, email: target.email, phone: target.phone, roles: target.roles },
        },
      })
    })
  } catch (error) {
    logger.exception("user.delete.failed", error)
    return { error: "Le compte n’a pas pu être supprimé. Réessayez dans un instant." }
  }

  logger.info("user.deleted", { actorId: auth.id, userId: target.id })
  refresh()
  return { ok: true }
}

function isSuper(auth: AuthContext) {
  return auth.roles.includes("SUPER_ADMIN")
}

type Target = NonNullable<Awaited<ReturnType<typeof loadTarget>>>

async function loadTarget(id: string) {
  if (!id) return null
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      username: true,
      email: true,
      phone: true,
      status: true,
      roles: { select: { role: { select: { code: true } } } },
    },
  })
  if (!user) return null
  return { ...user, roles: user.roles.map((link) => link.role.code) }
}

// Règles qui évitent de se verrouiller ou d'élever ses droits.
async function guard(
  auth: AuthContext,
  target: Target,
  change: { roles?: string[]; status?: string; deleting?: boolean },
) {
  const targetIsSuper = target.roles.includes("SUPER_ADMIN")
  if (targetIsSuper && !isSuper(auth)) return "Seul un super administrateur peut modifier un super administrateur."
  if (change.roles?.includes("SUPER_ADMIN") && !isSuper(auth)) {
    return "Seul un super administrateur peut attribuer le rôle de super administrateur."
  }

  const losesSuper =
    targetIsSuper && (change.deleting || !change.roles?.includes("SUPER_ADMIN") || change.status !== "ACTIVE")
  if (losesSuper) {
    const others = await prisma.user.count({
      where: {
        id: { not: target.id },
        deletedAt: null,
        status: "ACTIVE",
        roles: { some: { role: { code: "SUPER_ADMIN" } } },
      },
    })
    if (others === 0) return "Il doit rester au moins un super administrateur actif."
  }
  return null
}
