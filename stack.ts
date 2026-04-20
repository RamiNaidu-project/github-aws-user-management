import { TerraformStack, TerraformOutput } from "cdktf";
import { Construct } from "constructs";
import { GithubProvider } from "@cdktf/provider-github/lib/provider";
import { AwsProvider } from "@cdktf/provider-aws/lib/provider";
import { loadConfig, UsersYaml, Naming } from "./constructs/config-loader";
import { GithubTeam } from "./constructs/github-team";
import { AwsIamGroup } from "./constructs/aws-iam-group";
import { User } from "./constructs/user";

export interface UserManagementStackProps {
  environment: string;
  githubOrganization: string;
  awsRegion: string;
  configPath?: string;
  createLoginProfiles?: boolean;
}

export class UserManagementStack extends TerraformStack {
  constructor(scope: Construct, id: string, props: UserManagementStackProps) {
    super(scope, id);

    const {
      environment,
      githubOrganization,
      awsRegion,
      configPath,
      createLoginProfiles = true,
    } = props;

    // ── Providers ─────────────────────────────────────────────────────────────
    new GithubProvider(this, "github", { owner: githubOrganization });

    new AwsProvider(this, "aws", {
      region: awsRegion,
      defaultTags: [{ tags: { ManagedBy: "cdktf", Environment: environment, Project: "user-management" } }],
    });

    // ── Load config ───────────────────────────────────────────────────────────
    const config: UsersYaml = loadConfig(configPath);

    // ── GitHub Teams ──────────────────────────────────────────────────────────
    const githubTeamsMap = new Map<string, GithubTeam>();
    for (const teamConfig of config.teams) {
      const team = new GithubTeam(this, Naming.githubTeam(teamConfig.name), {
        config: teamConfig,
        organization: githubOrganization,
      });
      githubTeamsMap.set(teamConfig.name, team);
    }

    // ── AWS IAM Groups ────────────────────────────────────────────────────────
    const awsGroupsMap = new Map<string, AwsIamGroup>();
    for (const accountConfig of config.accounts) {
      const group = new AwsIamGroup(this, Naming.iamGroup(accountConfig.iamGroupName), {
        config: accountConfig,
      });
      awsGroupsMap.set(accountConfig.alias, group);
    }

    // ── Users ─────────────────────────────────────────────────────────────────
    for (const userConfig of config.users) {
      new User(this, `user-${Naming.safe(userConfig.name)}`, {
        config: userConfig,
        githubTeamsMap,
        awsGroupsMap,
        githubOrganization,
        environment,
        createLoginProfile: createLoginProfiles,
      });
    }

    // ── Outputs ───────────────────────────────────────────────────────────────
    new TerraformOutput(this, "github-teams",  { value: config.teams.map((t) => t.name) });
    new TerraformOutput(this, "iam-groups",    { value: config.accounts.map((a) => a.iamGroupName) });
    new TerraformOutput(this, "managed-users", { value: config.users.map((u) => u.name) });
    new TerraformOutput(this, "environment",   { value: environment });
  }
}
