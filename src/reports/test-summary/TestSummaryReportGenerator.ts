import * as fs from "node:fs";
import * as path from "node:path";

import { QualityReport } from "../../models/QualityReport";

export class TestSummaryReportGenerator {
  async generate(
    report: QualityReport,
    reportDate: Date = new Date(),
  ): Promise<void> {
    const outputDir = "./reports/test-summary";

    fs.mkdirSync(outputDir, {
      recursive: true,
    });

    const lines: string[] = [];

    lines.push("# Test Summary Report");

    lines.push("");

    lines.push(
      `**Release Version:** ${report.releaseTestPlan?.releaseVersion ?? "Unknown"}`,
    );

    lines.push("");

    lines.push(
      `**Release Date:** ${report.releaseTestPlan?.releaseDate ?? "Unknown"}`,
    );

    lines.push("");

    lines.push(`**Generated:** ${this.formatDate(reportDate)} UTC`);

    lines.push("");

    //
    // Release Overview
    //

    lines.push("## Release Overview");

    lines.push("");

    lines.push(...this.buildReleaseOverview(report));

    lines.push("");

    //
    // Executive Summary
    //

    lines.push("## Executive Summary");

    lines.push("");

    lines.push(this.buildExecutiveSummary(report));

    lines.push("");

    //
    // Release Scope
    //

    lines.push("## Release Scope");

    lines.push("");

    lines.push(...this.buildReleaseScope(report));

    lines.push("");

    //
    // Test Results Summary
    //

    lines.push("## Test Results Summary");

    lines.push("");

    lines.push(...this.buildQualityOverview(report));

    lines.push("");

    //
    // Quality Assessment
    //

    lines.push("## Quality Assessment");

    lines.push("");

    lines.push(...this.buildQualityAssessment(report));

    lines.push("");

    //
    // Conclusion
    //

    lines.push("## Conclusion");

    lines.push("");

    lines.push(...this.buildConclusion(report));

    lines.push("");

    //
    // Release Recommendation
    //

    lines.push("## Release Recommendation");

    lines.push("");

    lines.push(...this.buildReleaseRecommendation(report));

    lines.push("");

    //
    // Write Report File
    //

    fs.writeFileSync(
      path.join(outputDir, "test-summary-report.md"),
      lines.join("\n"),
      "utf8",
    );

    console.log(
      `Test Summary Report written to ${path.join(
        outputDir,
        "test-summary-report.md",
      )}`,
    );
  }

  private buildReleaseOverview(report: QualityReport): string[] {
    const lines: string[] = [];

    const releaseVersion = report.releaseTestPlan?.releaseVersion ?? "Unknown";

    lines.push(
      `This report summarises testing activities completed for release ${releaseVersion}.`,
    );

    lines.push("");

    lines.push(
      "Testing evidence has been collected from automated and manual validation sources where applicable.",
    );

    return lines;
  }

  private buildExecutiveSummary(report: QualityReport): string {
    const assessment = report.assessment;

    if (!assessment) {
      return "Release assessment information is unavailable.";
    }

    const recommendation = assessment.recommendation.status;

    return `Testing activities for release ${
      report.releaseTestPlan?.releaseVersion ?? "Unknown"
    } have completed. ${
      assessment.failed
    } automated test failures were identified during validation resulting in a recommendation of ${recommendation}.`;
  }

  private buildReleaseScope(report: QualityReport): string[] {
    const lines: string[] = [];

    const releasePlan = report.releaseTestPlan;

    if (!releasePlan) {
      return lines;
    }

    const included = releasePlan.manualWorkbooks.filter(
      (workbook) => workbook.required,
    );

    const excluded = releasePlan.manualWorkbooks.filter(
      (workbook) => !workbook.required,
    );

    lines.push("### Included Areas");
    lines.push("");

    if (included.length === 0) {
      lines.push(
        "No manual regression workbooks were included within release scope for this release.",
      );

      lines.push("");
    } else {
      lines.push("| Area | Owner | Reason |");
      lines.push("|------|-------|--------|");

      for (const workbook of included) {
        lines.push(
          `| ${this.formatWorkbookName(workbook.workbookId)} | ${
            workbook.owner ?? "Unassigned"
          } | ${workbook.reason ?? "Not specified"} |`,
        );
      }

      lines.push("");
    }

    if (excluded.length > 0) {
      lines.push("### Excluded Areas");
      lines.push("");

      const uniqueReasons = [
        ...new Set(
          excluded.map(
            (workbook) => workbook.reason?.trim() ?? "Not specified",
          ),
        ),
      ];

      if (uniqueReasons.length === 1) {
        lines.push(
          `The following workbook areas were excluded from scope because: "${uniqueReasons[0]}".`,
        );

        lines.push("");

        for (const workbook of excluded) {
          lines.push(`- ${this.formatWorkbookName(workbook.workbookId)}`);
        }
      } else {
        lines.push(
          "The following workbook areas were excluded from release scope:",
        );

        lines.push("");

        lines.push("| Area | Reason |");
        lines.push("|------|--------|");

        for (const workbook of excluded) {
          lines.push(
            `| ${this.formatWorkbookName(workbook.workbookId)} | ${
              workbook.reason ?? "Not specified"
            } |`,
          );
        }
      }

      lines.push("");
    }

    return lines;
  }

  private buildQualityOverview(report: QualityReport): string[] {
    const lines: string[] = [];

    lines.push("| Test Suite | Total | Passed | Failed | Skipped |");
    lines.push("|------------|------:|-------:|-------:|--------:|");

    lines.push(
      `| Cypress | ${report.cypress.totalTests} | ${report.cypress.passed} | ${report.cypress.failed} | ${report.cypress.skipped} |`,
    );

    lines.push(
      `| Backend Unit | ${report.backendUnit.total} | ${report.backendUnit.passed} | ${report.backendUnit.failed} | ${report.backendUnit.skipped} |`,
    );

    lines.push(
      `| Backend Integration | ${report.backendIntegration.total} | ${report.backendIntegration.passed} | ${report.backendIntegration.failed} | ${report.backendIntegration.skipped} |`,
    );

    lines.push("");

    const assessment = report.assessment;

    if (assessment) {
      lines.push(`Overall automated pass rate: **${assessment.passRate}%**`);

      lines.push("");

      lines.push(
        `Automated failures identified during validation: **${assessment.failed}**`,
      );

      lines.push("");
    }

    return lines;
  }

  private buildQualityAssessment(report: QualityReport): string[] {
    const lines: string[] = [];

    const assessment = report.assessment;

    if (!assessment) {
      return lines;
    }

    lines.push("### Positive Outcomes");

    lines.push("");

    if (assessment.manualFailures === 0) {
      lines.push("- No manual regression failures were identified.");
    }

    if (assessment.manualNotRun === 0) {
      lines.push("- No manual validation activities remain outstanding.");
    }

    if (report.backendUnit.failed === 0) {
      lines.push("- Backend Unit testing completed without failures.");
    }

    if (report.backendIntegration.failed === 0) {
      lines.push("- Backend Integration testing completed without failures.");
    }

    lines.push("");

    lines.push("### Areas of Concern");

    lines.push("");

    if (report.cypress.failed > 0) {
      lines.push(
        `- ${report.cypress.failed} Cypress failures were identified.`,
      );
    }

    if (assessment.failed > 0) {
      lines.push(
        `- ${assessment.failed} automated failures remain unresolved.`,
      );
    }

    if (assessment.recommendation.status === "🔴 Do Not Release") {
      lines.push("- Release approval criteria have not been met.");
      lines.push("- Further investigation is required before deployment.");
    }

    return lines;
  }

  private buildConclusion(report: QualityReport): string[] {
    const lines: string[] = [];

    const assessment = report.assessment;

    if (!assessment) {
      lines.push("Release assessment information is unavailable.");

      return lines;
    }

    const releaseVersion = report.releaseTestPlan?.releaseVersion ?? "Unknown";

    lines.push(
      `Testing activities for release ${releaseVersion} have completed.`,
    );

    lines.push("");

    const requiredWorkbooks =
      report.releaseTestPlan?.manualWorkbooks.filter(
        (workbook) => workbook.required,
      ).length ?? 0;

    if (requiredWorkbooks === 0) {
      lines.push(
        "No manual regression activities were required for this release.",
      );
    } else if (assessment.manualFailures === 0) {
      lines.push(
        "All required manual regression activities completed successfully.",
      );
    } else {
      lines.push(
        `${assessment.manualFailures} manual regression failures were identified during validation.`,
      );
    }

    lines.push("");

    if (assessment.failed > 0) {
      lines.push(
        `${assessment.failed} automated test failures remain unresolved and release approval criteria have not been met.`,
      );
    } else {
      lines.push("No unresolved automated failures remain outstanding.");
    }

    lines.push("");

    lines.push(
      `The current release recommendation is ${assessment.recommendation.status}.`,
    );

    return lines;
  }

  private buildReleaseRecommendation(report: QualityReport): string[] {
    const lines: string[] = [];

    const assessment = report.assessment;

    if (!assessment) {
      return lines;
    }

    lines.push(`### ${assessment.recommendation.status}`);

    lines.push("");

    lines.push("Reasons:");

    lines.push("");

    for (const reason of assessment.recommendation.rationale.slice(0, 5)) {
      lines.push(`- ${reason}`);
    }

    return lines;
  }

  private formatDate(date: Date): string {
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  }

  private formatWorkbookName(workbookId: string): string {
    return workbookId
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
}
