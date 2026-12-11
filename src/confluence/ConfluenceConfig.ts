import { env } from "../config/env";

export class ConfluenceConfig {
  static readonly baseUrl = env.confluence.baseUrl;

  static readonly email = env.confluence.email;

  static readonly apiToken = env.confluence.apiToken;

  static readonly spaceKey = env.confluence.spaceKey;
}
