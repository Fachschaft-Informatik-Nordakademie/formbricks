import { SettingsCard } from "@/app/(app)/workspaces/[workspaceId]/settings/components/SettingsCard";
import { DEFAULT_LOCALE, IS_FORMBRICKS_CLOUD } from "@/lib/constants";
import { getUserLocale } from "@/lib/user/service";
import { getTranslate } from "@/lingodotdev/server";
import { getOrganizationAuth } from "@/modules/organization/lib/utils";
import { canGrantOrganizationWriteAccess } from "@/modules/organization/settings/api-keys/lib/organization-access";
import { getWorkspacesByOrganizationId } from "@/modules/organization/settings/api-keys/lib/workspaces";
import { redirectBillingRoleFromRestrictedOrgSettings } from "@/modules/settings/lib/redirect-billing-role";
import { PageContentWrapper } from "@/modules/ui/components/page-content-wrapper";
import { PageHeader } from "@/modules/ui/components/page-header";
import { ApiKeyList } from "./components/api-key-list";

export const APIKeysPage = async (props: Readonly<{ params: Promise<{ organizationId: string }> }>) => {
  const params = await props.params;
  const t = await getTranslate();

  await redirectBillingRoleFromRestrictedOrgSettings(params.organizationId);

  const { currentUserMembership, organization, session } = await getOrganizationAuth(params.organizationId);

  // ENG-3075: the organization-access *write* toggle mints a key that can manage the organization's
  // users, teams and workspace-team grants, so it is offered only to someone who clears
  // USER_MANAGEMENT_MINIMUM_ROLE. `createApiKeyAction` asks the same question — this only keeps the UI
  // from offering what the mutation would refuse.
  const [workspaces, locale, canGrantWriteAccess] = await Promise.all([
    getWorkspacesByOrganizationId(organization.id),
    getUserLocale(session.user.id),
    canGrantOrganizationWriteAccess(session.user.id, organization.id),
  ]);

  const canAccessApiKeys = currentUserMembership.role === "owner" || currentUserMembership.role === "manager";

  if (!canAccessApiKeys) throw new Error(t("common.not_authorized"));

  return (
    <PageContentWrapper>
      <PageHeader pageTitle={t("common.api_keys")} />
      <SettingsCard
        title={t("common.api_keys")}
        description={t("workspace.settings.api_keys.api_keys_description")}>
        <ApiKeyList
          organizationId={organization.id}
          locale={locale ?? DEFAULT_LOCALE}
          isReadOnly={!canAccessApiKeys}
          workspaces={workspaces}
          isFormbricksCloud={IS_FORMBRICKS_CLOUD}
          canGrantOrganizationWriteAccess={canGrantWriteAccess}
        />
      </SettingsCard>
    </PageContentWrapper>
  );
};
