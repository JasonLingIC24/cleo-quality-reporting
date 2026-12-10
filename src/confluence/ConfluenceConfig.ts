export class ConfluenceConfig {
  static readonly baseUrl = process.env.ATLASSIAN_BASE_URL!;

  static readonly email = process.env.ATLASSIAN_EMAIL!;

  static readonly apiToken = process.env.ATLASSIAN_API_TOKEN!;

  static readonly spaceKey = process.env.ATLASSIAN_SPACE_KEY_KEY!;
}
