export type AccountIdentity = {
  firstName: string
  lastName: string
  email: string
  roleLabel: string
  initials: string
}

export function accountDisplayName(identity: Pick<AccountIdentity, "firstName" | "lastName">) {
  if (!identity.lastName) return identity.firstName
  return `${identity.firstName} ${identity.lastName.toLocaleUpperCase("fr-FR")}`
}
