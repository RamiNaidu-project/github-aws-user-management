import { Construct } from "constructs";
import { IamUser } from "@cdktf/provider-aws/lib/iam-user";
import { IamUserGroupMembership } from "@cdktf/provider-aws/lib/iam-user-group-membership";
import { IamUserLoginProfile } from "@cdktf/provider-aws/lib/iam-user-login-profile";
import { Naming, UserConfig } from "./config-loader";
import { AwsIamGroup } from "./aws-iam-group";

export interface AwsUserProps {
  config: UserConfig;
  groupsMap: Map<string, AwsIamGroup>;
  path?: string;
  createLoginProfile?: boolean;
  environment: string;
}

export class AwsUser extends Construct {
  public readonly user: IamUser;
  public readonly loginProfile: IamUserLoginProfile | undefined;
  public readonly groupMembership: IamUserGroupMembership;
  public readonly userName: string;

  constructor(scope: Construct, id: string, props: AwsUserProps) {
    super(scope, id);
    const { config, groupsMap, path = "/", createLoginProfile = true, environment } = props;

    this.userName = Naming.iamUser(config.name);

    // 1. Create IAM user
    this.user = new IamUser(this, this.userName, {
      name: this.userName,
      path,
      forceDestroy: true,
      tags: {
        Name:           config.displayName,
        Email:          config.email,
        GithubUsername: config.name,
        AwsAccount:     config.aws_account,
        Environment:    environment,
        ManagedBy:      "cdktf",
        ...config.tags,
      },
    });

    // 2. Create console login profile (password reset on first login)
    if (createLoginProfile) {
      this.loginProfile = new IamUserLoginProfile(
        this,
        `${this.userName}-login-profile`,
        { user: this.user.name, passwordResetRequired: true }
      );
    }

    // 3. Add user to their IAM group
    const group = groupsMap.get(config.aws_account);
    if (!group)
      throw new Error(`AwsUser "${config.name}": account "${config.aws_account}" not found`);

    this.groupMembership = new IamUserGroupMembership(
      this,
      `${this.userName}-group-membership`,
      { user: this.user.name, groups: [group.groupName], dependsOn: [this.user] }
    );
  }
}
