import { Construct } from "constructs";
import { Membership } from "@cdktf/provider-github/lib/membership";
import { Naming, UserConfig } from "./config-loader";
import { GithubTeam, GithubTeamMember } from "./github-team";

export interface GithubUserProps {
  config: UserConfig;
  teamsMap: Map<string, GithubTeam>;
  organization: string;
}

export class GithubUser extends Construct {
  public readonly membership: Membership;
  public readonly teamMember: GithubTeamMember;
  public readonly username: string;

  constructor(scope: Construct, id: string, props: GithubUserProps) {
    super(scope, id);
    const { config, teamsMap } = props;
    this.username = config.name;

    // 1. Add user to organisation
    this.membership = new Membership(
      this,
      Naming.githubMembership(config.name),
      {
        username: config.name,
        role: config.role === "admin" ? "admin" : "member",
      }
    );

    // 2. Add user to their team
    const team = teamsMap.get(config.github_team);
    if (!team)
      throw new Error(`GithubUser "${config.name}": team "${config.github_team}" not found`);

    this.teamMember = new GithubTeamMember(
      this,
      `team-member-${config.name}-${config.github_team}`,
      {
        username: config.name,
        team,
        role: config.role === "admin" ? "maintainer" : "member",
      }
    );
  }
}
