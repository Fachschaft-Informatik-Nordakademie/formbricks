import "server-only";
import { TOrganizationAccess } from "@formbricks/types/api-key";
import { OperationNotAllowedError } from "@formbricks/types/errors";
import { USER_MANAGEMENT_MINIMUM_ROLE } from "@/lib/constants";
import { getMembershipByUserIdOrganizationId } from "@/lib/membership/service";
import { getUserManagementAccess } from "@/lib/membership/utils";

/**
 * Whether `userId` clears the organization's user-management floor (`USER_MANAGEMENT_MINIMUM_ROLE`).
 *
 * FSINF: upstream asks this through its SpiceDB `can()` (6.x); this fork has no SpiceDB, so it asks the
 * membership role directly, the same check the v2 organization user routes use. One helper keeps the
 * settings page and the mint action on the same question.
 */
export const canGrantOrganizationWriteAccess = async (
  userId: string,
  organizationId: string
): Promise<boolean> => {
  const membership = await getMembershipByUserIdOrganizationId(userId, organizationId);
  if (!membership) return false;
  return getUserManagementAccess(membership.role, USER_MANAGEMENT_MINIMUM_ROLE);
};

/**
 * ENG-3075: the floor has to be applied when the key is minted, not when it is used.
 *
 * API keys are owned by the organization rather than by whoever created them — a key set up by an
 * engineer who later leaves has to keep working — so the authority a key carries is fixed once, here,
 * instead of being re-derived from the creator's current role on every request.
 *
 * Only `write` is gated. The v2 organization routes apply the floor to writes alone; org read access
 * grants nothing beyond listing the organization's users and teams.
 */
export const assertCanGrantOrganizationAccess = async (
  userId: string,
  organizationId: string,
  organizationAccess: TOrganizationAccess
): Promise<void> => {
  if (organizationAccess?.accessControl?.write !== true) return;

  if (!(await canGrantOrganizationWriteAccess(userId, organizationId))) {
    throw new OperationNotAllowedError("User management is not allowed for your role");
  }
};
