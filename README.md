# CDKTF GitHub & AWS User Management

Infrastructure-as-Code using CDKTF (TypeScript) to manage GitHub organisation members and AWS IAM users from a single configuration file.

---

## Project Structure

```
├── config/
│   └── users.yaml              ← Single source of truth for all users
├── constructs/
│   ├── config-loader.ts        ← YAML loader, types, naming helpers
│   ├── github-team.ts          ← GithubTeam + GithubTeamMember constructs
│   ├── github-user.ts          ← GithubUser construct
│   ├── aws-iam-group.ts        ← AwsIamGroup construct
│   ├── aws-user.ts             ← AwsUser construct
│   └── user.ts                 ← User (top-level component)
├── tests/
│   └── stack.test.ts           ← Unit tests
├── .github/workflows/
│   └── deploy.yml              ← CI/CD pipeline
├── main.ts                     ← App entrypoint
├── stack.ts                    ← UserManagementStack
├── cdktf.json
├── package.json
└── tsconfig.json
```

---

## How to Run

### 1. Install dependencies
```bash
npm install
npm install -g cdktf-cli
cdktf get
```

### 2. Set credentials
```bash
export GITHUB_TOKEN="ghp_your_token"
export GITHUB_ORG="your-github-org"
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"
```

### 3. Preview changes
```bash
cdktf diff --stack dev-stack
```

### 4. Deploy
```bash
npm run deploy:dev       # Deploy dev
npm run deploy:staging   # Deploy staging
npm run deploy:prod      # Deploy prod
```

---

## How to Add / Remove Users

Edit `config/users.yaml` only — no code changes needed.

### Add a user
```yaml
users:
  - name: frank
    displayName: "Frank Ocean"
    email: frank@example.com
    github_team: backend    # must match a team name
    aws_account: dev        # must match an account alias
    role: member
    tags:
      department: engineering
```

### Remove a user
Delete the user block from `users.yaml` and redeploy.

---

## Running Tests
```bash
npm test
npm run test:coverage
```

---

## Environments

| Stack | Purpose | Login Profiles |
|-------|---------|---------------|
| dev-stack | Development | ✅ Enabled |
| staging-stack | Staging | ✅ Enabled |
| prod-stack | Production | ❌ Disabled (SSO only) |

---

## Secret Management

Store these in GitHub Actions secrets:

| Secret | Description |
|--------|-------------|
| `GH_TOKEN` | GitHub PAT with org admin scope |
| `AWS_ACCESS_KEY_ID` | AWS key for dev/staging |
| `AWS_SECRET_ACCESS_KEY` | AWS secret for dev/staging |
| `AWS_ACCESS_KEY_ID_PROD` | AWS key for prod |
| `AWS_SECRET_ACCESS_KEY_PROD` | AWS secret for prod |

---

## Assumptions

- GitHub users must already exist (GitHub does not allow programmatic user creation)
- All environments share the same `config/users.yaml`
- Production users access AWS via SSO — no console login profiles
- `forceDestroy: true` on IAM users allows clean teardown in CI
