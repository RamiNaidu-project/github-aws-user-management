import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserConfig {
  name: string;
  displayName: string;
  email: string;
  github_team: string;
  aws_account: string;
  role?: "admin" | "member";
  tags?: Record<string, string>;
}

export interface TeamConfig {
  name: string;
  description: string;
  privacy: "closed" | "secret";
}

export interface AccountConfig {
  alias: string;
  description: string;
  iamGroupName: string;
  policies: string[];
}

export interface UsersYaml {
  users: UserConfig[];
  teams: TeamConfig[];
  accounts: AccountConfig[];
}

// ─── Naming Conventions ───────────────────────────────────────────────────────

export const Naming = {
  iamUser:           (name: string)              => `iam-user-${name}`,
  iamGroup:          (groupName: string)         => `iam-group-${groupName}`,
  githubTeam:        (slug: string)              => `github-team-${slug}`,
  githubMembership:  (name: string)              => `github-membership-${name}`,
  githubTeamMember:  (name: string, team: string)=> `github-team-member-${name}-${team}`,
  safe:              (s: string)                 => s.replace(/[^a-z0-9-_]/gi, "-").toLowerCase(),
};

// ─── Loader ───────────────────────────────────────────────────────────────────

export function loadConfig(configPath?: string): UsersYaml {
  const filePath = configPath ?? path.resolve(__dirname, "../config/users.yaml");
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = yaml.load(raw) as UsersYaml;
  validateConfig(parsed);
  return parsed;
}

function validateConfig(config: UsersYaml): void {
  const teamNames     = new Set(config.teams.map((t) => t.name));
  const accountAliases = new Set(config.accounts.map((a) => a.alias));
  const errors: string[] = [];

  for (const user of config.users) {
    if (!teamNames.has(user.github_team))
      errors.push(`User "${user.name}" references unknown github_team "${user.github_team}"`);
    if (!accountAliases.has(user.aws_account))
      errors.push(`User "${user.name}" references unknown aws_account "${user.aws_account}"`);
    if (!user.email)
      errors.push(`User "${user.name}" is missing an email address`);
  }

  const names = config.users.map((u) => u.name);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  if (dupes.length)
    errors.push(`Duplicate user names: ${dupes.join(", ")}`);

  if (errors.length)
    throw new Error(`Config validation failed:\n  - ${errors.join("\n  - ")}`);
}
