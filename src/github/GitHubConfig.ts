import { env } from "../config/env";

export class GitHubConfig {
  static readonly token = env.github.token;

  static readonly owner = "Cleo-Systems";

  static readonly repo = "elevate-monorepo";
}
