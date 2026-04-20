import { Construct } from "constructs";
import { Team } from "@cdktf/provider-github/lib/team";
import { TeamMembership } from "@cdktf/provider-github/lib/team-membership";
import { Naming, TeamConfig } from "./config-loader";

export interface GithubTeamProps {
  config: TeamConfig;
  organization: string;
}

export interface GithubTeamMemberProps {
  username: string;
  team: GithubTeam;
  role?: "member" | "maintainer";
}

export class GithubTeam extends Construct {
  public readonly team: Team;
  public readonly teamId: string;
  public readonly slug: string;

  constructor(scope: Construct, id: string, props: GithubTeamProps) {
    super(scope, id);
    const { config } = props;

    this.team = new Team(this, Naming.githubTeam(config.name), {
      name: config.name,
      description: config.description,
      privacy: config.privacy,
    });

    this.teamId = this.team.id;
    this.slug   = config.name;
  }
}

export class GithubTeamMember extends Construct {
  public readonly membership: TeamMembership;

  constructor(scope: Construct, id: string, props: GithubTeamMemberProps) {
    super(scope, id);
    const { username, team, role = "member" } = props;

    this.membership = new TeamMembership(
      this,
      Naming.githubTeamMember(username, team.slug),
      { teamId: team.teamId, username, role }
    );
  }
}
