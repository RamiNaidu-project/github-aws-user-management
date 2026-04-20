import { App } from "cdktf";
import { UserManagementStack } from "./stack";

const app = new App();

const GITHUB_ORG = process.env.GITHUB_ORG ?? "my-github-org";
const AWS_REGION = process.env.AWS_REGION ?? "us-east-1";

// Dev stack
new UserManagementStack(app, "dev-stack", {
  environment:        "dev",
  githubOrganization: GITHUB_ORG,
  awsRegion:          AWS_REGION,
  createLoginProfiles: true,
});

// Staging stack
new UserManagementStack(app, "staging-stack", {
  environment:        "staging",
  githubOrganization: GITHUB_ORG,
  awsRegion:          AWS_REGION,
  createLoginProfiles: true,
});

// Prod stack — no login profiles (SSO only)
new UserManagementStack(app, "prod-stack", {
  environment:        "prod",
  githubOrganization: GITHUB_ORG,
  awsRegion:          AWS_REGION,
  createLoginProfiles: false,
});

app.synth();
