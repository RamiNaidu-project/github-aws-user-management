import { Construct } from "constructs";
import { IamGroup } from "@cdktf/provider-aws/lib/iam-group";
import { IamGroupPolicyAttachment } from "@cdktf/provider-aws/lib/iam-group-policy-attachment";
import { Naming, AccountConfig } from "./config-loader";

export interface AwsIamGroupProps {
  config: AccountConfig;
  path?: string;
}

export class AwsIamGroup extends Construct {
  public readonly group: IamGroup;
  public readonly groupName: string;
  public readonly accountAlias: string;

  constructor(scope: Construct, id: string, props: AwsIamGroupProps) {
    super(scope, id);
    const { config, path = "/" } = props;

    this.group = new IamGroup(this, Naming.iamGroup(config.iamGroupName), {
      name: config.iamGroupName,
      path,
    });

    this.groupName    = config.iamGroupName;
    this.accountAlias = config.alias;

    // Attach each policy separately for clean state tracking
    config.policies.forEach((policyArn, index) => {
      new IamGroupPolicyAttachment(
        this,
        `${Naming.iamGroup(config.iamGroupName)}-policy-${index}`,
        { group: this.group.name, policyArn }
      );
    });
  }
}
