import * as fs from "node:fs/promises";
import * as path from "node:path";
import { env } from "../config/env";
import { marked } from "marked";
import { ConfluenceClient } from "./ConfluenceClient";
import { ConfluencePageIds } from "./ConfluencePageIds";

export class WeeklyInvestigationPublisher {
  private readonly client = new ConfluenceClient();

  async publishInvestigationReports(
    investigationPageId: string,
    reportsDirectory = "./reports/failure-investigation",
  ): Promise<Map<string, string>> {
    const parent = await this.client.getPageById(investigationPageId);

    const publishedPages = new Map<string, string>();

    if (!parent.spaceId) {
      throw new Error(
        `Investigation page ${investigationPageId} has no spaceId`,
      );
    }

    const files = (await fs.readdir(reportsDirectory))
      .filter((file) => file.endsWith(".md") && file !== "index.md")
      .sort();

    for (const file of files) {
      const markdown = await fs.readFile(
        path.join(reportsDirectory, file),
        "utf8",
      );

      const html = await marked.parse(markdown);

      const reportName = path.basename(file, ".md");

      const runIdMatch = parent.title.match(/(?:Run\s+|\()(\d+)\)?$/);

      if (!runIdMatch) {
        throw new Error(
          `Could not determine GitHub run ID from investigation title: ${parent.title}`,
        );
      }

      const runId = runIdMatch[1];

      const title = `${reportName} (${runId})`;

      //
      // Backward compatibility with existing child pages
      //

      const legacyTitle = `${reportName} - ${parent.title}`;

      const existing =
        (await this.client.findPageByTitleAndParent(
          title,
          investigationPageId,
        )) ??
        (await this.client.findPageByTitleAndParent(
          legacyTitle,
          investigationPageId,
        ));

      if (existing) {
        publishedPages.set(file, existing.id);

        console.log(`Investigation report already exists: ${title}`);

        continue;
      }

      const page = await this.client.createPage(
        title,
        investigationPageId,
        parent.spaceId,
        html,
      );

      publishedPages.set(file, page.id);

      console.log(`Published investigation report: ${title} (${page.id})`);
    }
    return publishedPages;
  }

  private buildInvestigationNavigation(
    publishedPages: Map<string, string>,
  ): string {
    const lines: string[] = [];

    lines.push("## Investigation Reports");
    lines.push("");
    lines.push("| Report | Investigation |");
    lines.push("|--------|---------------|");

    const sortedPages = [...publishedPages.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    );

    for (const [fileName, pageId] of sortedPages) {
      const title = path.basename(fileName, ".md");

      const url = `${env.confluence.baseUrl}/wiki/spaces/${env.confluence.spaceKey}/pages/${pageId}`;

      lines.push(`| ${title} | [Open Investigation](${url}) |`);
    }

    lines.push("");

    return lines.join("\n");
  }

  async publishInvestigationSummary(
    investigationPageId: string,
    publishedPages: Map<string, string>,
    reportsDirectory = "./reports/failure-investigation",
  ): Promise<void> {
    const markdown = await fs.readFile(
      path.join(reportsDirectory, "index.md"),
      "utf8",
    );

    const navigation = this.buildInvestigationNavigation(publishedPages);

    const content = `${markdown}\n\n${navigation}`;

    const html = await marked.parse(content);

    const page = await this.client.getPageById(investigationPageId);

    await this.client.updatePage(
      page.id,
      page.title,
      page.version.number,
      html,
    );

    console.log(`Published investigation summary: ${page.title}`);
  }

  async ensureInvestigationPage(
    runId: number,
    date: Date = new Date(),
  ): Promise<string> {
    const formattedDate = date.toISOString().slice(0, 10);

    const displayDate = date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });

    const title = `QA Investigation - ${displayDate} (${runId})`;

    //
    // Backward compatibility with existing investigation pages
    //

    const legacyTitle = `Investigation - ${formattedDate} - Run ${runId}`;

    const existing =
      (await this.client.findPageByTitle(title)) ??
      (await this.client.findPageByTitle(legacyTitle));

    if (existing) {
      console.log(`Investigation page already exists: ${title}`);

      return existing.id;
    }

    const parentPageId = ConfluencePageIds.nightlyParentPageId;

    const parent = await this.client.getPageById(parentPageId);

    if (!parent.spaceId) {
      throw new Error(`Confluence parent page ${parentPageId} has no spaceId`);
    }

    const content = [
      "<h1>QA Investigation</h1>",
      `<p>Investigation Date: ${formattedDate}</p>`,
      `<p>GitHub Actions Run: ${runId}</p>`,
      "<p>Individual investigation reports will be published beneath this page.</p>",
    ].join("\n");

    const page = await this.client.createPage(
      title,
      parentPageId,
      parent.spaceId,
      content,
    );

    console.log(`Created investigation page: ${title}`);

    return page.id;
  }
}
