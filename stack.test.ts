import { Testing, TerraformStack } from "cdktf";
import { UserManagementStack } from "../stack";
import { loadConfig, Naming } from "../constructs/config-loader";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import * as yaml from "js-yaml";

function writeTempConfig(content: object): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cdktf-test-"));
  const filePath = path.join(dir, "users.yaml");
  fs.writeFileSync(filePath, yaml.dump(content));
  return filePath;
}

const baseConfig = {
  teams: [
    { name: "backend",  description: "Backend team",  privacy: "closed" },
    { name: "frontend", description: "Frontend team", privacy: "closed" },
  ],
  accounts: [
    { alias: "dev",  description: "Dev",  iamGroupName: "dev-developers", policies: ["arn:aws:iam::aws:policy/ReadOnlyAccess"] },
    { alias: "prod", description: "Prod", iamGroupName: "prod-readonly",  policies: ["arn:aws:iam::aws:policy/ReadOnlyAccess"] },
  ],
  users: [
    { name: "alice", displayName: "Alice", email: "alice@example.com", github_team: "backend",  aws_account: "dev",  role: "member" },
    { name: "bob",   displayName: "Bob",   email: "bob@example.com",   github_team: "frontend", aws_account: "prod", role: "member" },
  ],
};

describe("Naming conventions", () => {
  test("iamUser",          () => expect(Naming.iamUser("alice")).toBe("iam-user-alice"));
  test("iamGroup",         () => expect(Naming.iamGroup("dev-developers")).toBe("iam-group-dev-developers"));
  test("githubTeam",       () => expect(Naming.githubTeam("backend")).toBe("github-team-backend"));
  test("githubTeamMember", () => expect(Naming.githubTeamMember("alice","backend")).toBe("github-team-member-alice-backend"));
  test("safe sanitises",   () => expect(Naming.safe("Alice Smith!")).toBe("alice-smith-"));
});

describe("Config loader", () => {
  test("loads valid config", () => {
    const config = loadConfig(writeTempConfig(baseConfig));
    expect(config.users).toHaveLength(2);
  });
  test("throws on unknown github_team", () => {
    const bad = { ...baseConfig, users: [{ name: "x", displayName: "X", email: "x@x.com", github_team: "unknown", aws_account: "dev" }] };
    expect(() => loadConfig(writeTempConfig(bad))).toThrow(/unknown github_team/);
  });
  test("throws on unknown aws_account", () => {
    const bad = { ...baseConfig, users: [{ name: "x", displayName: "X", email: "x@x.com", github_team: "backend", aws_account: "unknown" }] };
    expect(() => loadConfig(writeTempConfig(bad))).toThrow(/unknown aws_account/);
  });
  test("throws on duplicate names", () => {
    const bad = { ...baseConfig, users: [...baseConfig.users, { name: "alice", displayName: "Alice2", email: "a2@x.com", github_team: "backend", aws_account: "dev" }] };
    expect(() => loadConfig(writeTempConfig(bad))).toThrow(/Duplicate/);
  });
});

describe("Stack synthesis", () => {
  let synthesized: string;

  beforeAll(() => {
    const app   = Testing.app();
    const stack = new UserManagementStack(app, "test-stack", {
      environment: "dev", githubOrganization: "test-org", awsRegion: "us-east-1",
      configPath: writeTempConfig(baseConfig), createLoginProfiles: true,
    });
    synthesized = Testing.synth(stack);
  });

  test("synthesizes without errors", () => expect(synthesized).toBeDefined());
  test("creates correct IAM user count", () => {
    const parsed = JSON.parse(synthesized);
    expect(Object.keys(parsed?.resource?.aws_iam_user ?? {})).toHaveLength(2);
  });
  test("creates correct IAM group count", () => {
    const parsed = JSON.parse(synthesized);
    expect(Object.keys(parsed?.resource?.aws_iam_group ?? {})).toHaveLength(2);
  });
  test("creates correct GitHub team count", () => {
    const parsed = JSON.parse(synthesized);
    expect(Object.keys(parsed?.resource?.github_team ?? {})).toHaveLength(2);
  });
  test("IAM user names follow convention", () => {
    const parsed = JSON.parse(synthesized);
    const names: string[] = Object.values(parsed?.resource?.aws_iam_user ?? {}).map((u: unknown) => (u as { name: string }).name);
    names.forEach((n) => expect(n).toMatch(/^iam-user-/));
  });
  test("prod stack skips login profiles", () => {
    const app   = Testing.app();
    const stack = new UserManagementStack(app, "prod-test", {
      environment: "prod", githubOrganization: "test-org", awsRegion: "us-east-1",
      configPath: writeTempConfig(baseConfig), createLoginProfiles: false,
    });
    const out = JSON.parse(Testing.synth(stack));
    expect(out?.resource?.aws_iam_user_login_profile).toBeUndefined();
  });
});
