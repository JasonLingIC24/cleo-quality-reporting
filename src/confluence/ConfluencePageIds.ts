import { env } from "../config/env";

export class ConfluencePageIds {
  static readonly nightlyParentPageId = env.confluence.nightlyParentPageId;

  static readonly releaseParentPageId = env.confluence.releaseParentPageId;
}
