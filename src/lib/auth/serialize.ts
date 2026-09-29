import type { UserProfile } from "@prisma/client"

export function toPublicUser(profile: UserProfile): Omit<UserProfile, "passwordHash"> {
  const publicProfile: Partial<UserProfile> = { ...profile }
  delete publicProfile.passwordHash
  return publicProfile as Omit<UserProfile, "passwordHash">
}
