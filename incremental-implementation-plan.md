# Cleo Quality Reporting - Incremental Implementation Plan

## Purpose

This roadmap defines the next evolution of the **cleo-quality-reporting** platform following completion of:

- Release Test Plan support
- Workbook progress reporting
- Release Readiness Report improvements
- Test Summary Report implementation

The objective is to expand the platform into a multi-channel quality reporting solution while preserving the existing architecture:

```text
GitHub Artifacts
    ↓
Parsers
    ↓
QualityReportFactory
    ↓
QualityReport
    ↓
Report Generators
    ↓
Output Channels
```

The guiding principle is:

> QualityReport remains the single source of truth for all reporting, publishing, and integration activities.

---

# Target End State

```text
GitHub Artifacts
        ↓
Parsers
        ↓
QualityReportFactory
        ↓
QualityReport
        ↓
Report Documents
        ↓
Renderers
        ├── Markdown
        ├── DOCX
        └── Confluence
        ↓
Publishers
        ├── File System
        ├── Confluence
        ├── Jira
        └── SharePoint (Future)
```

---

# Architectural Principles

## Preserve a Single Source of Truth

All reporting, publishing, and integrations must consume:

```text
QualityReport
```

No integration should independently re-parse artifacts or generate report content.

---

## Separate Content from Rendering

Move toward:

```text
QualityReport
    ↓
ReportDocument
    ↓
Renderer
```

rather than:

```text
QualityReport
    ↓
Markdown Generator
```

This enables:

- Markdown output
- DOCX output
- Confluence publishing
- Future PDF output
- Future SharePoint publishing

from the same content model.

---

## Avoid Parallel Report Pipelines

Do not maintain separate implementations for:

- Markdown reports
- DOCX reports
- Confluence reports

Instead:

```text
Build Content Once
Render Everywhere
```

---

# Phase 1 - Confluence Expansion

## Objective

Extend the existing Confluence publishing capability so all report types can be published consistently.

---

## 1.1 Publish Test Summary Reports

### Current

```text
Release Readiness Report
    ↓
Confluence
```

### Target

```text
Release Readiness Report
Test Summary Report
Failure Investigation Report
    ↓
Confluence
```

### New Classes

```text
src/publishing/confluence/

    TestSummaryPublisher.ts

    ReleaseReportPublisher.ts
```

### Responsibilities

```text
Generate report markdown
        ↓
Create release page hierarchy
        ↓
Publish report page
        ↓
Return Confluence URL
```

### Deliverable

Ability to publish:

```text
reports/test-summary/test-summary-report.md
```

to Confluence using the existing publishing infrastructure.

---

## 1.2 Implement Release Hierarchy

### Current Limitation

Publishing is focused on individual pages without a scalable historical structure.

### New Hierarchy

```text
Elevate Quality Reports

├── Releases
│
├── 2026
│   ├── 26.25.1
│   ├── 26.25.2
│   └── 26.25.3
│
├── 2027
│   ├── 27.1.0
│   └── 27.2.0
```

Each release page contains:

```text
v26.25.5

├── Release Readiness Report
├── Test Summary Report
└── Failure Investigation Report
```

### Benefits

- Historical traceability
- No report overwrites
- Easy navigation
- Scales indefinitely

---

## 1.3 Introduce Page Tracking

### New Model

```ts
export interface PublishedReportPage {
  releaseVersion: string;
  reportType: string;
  pageId: string;
  pageUrl: string;
}
```

### Purpose

Track:

- Release version
- Report type
- Page ID
- Confluence URL

for future Jira integration and traceability.

---

## 1.4 Historical Publishing

### New Service

```text
HistoricalReportPublisher.ts
```

### Responsibilities

```text
Discover markdown reports
        ↓
Resolve release version
        ↓
Create hierarchy
        ↓
Publish page
        ↓
Store page mapping
```

### Deliverable

Ability to publish historical reports without rerunning GitHub workflows.

---

# Phase 2 - Shared Report Document Model

## Objective

Create a reusable report document abstraction that can be rendered to multiple formats.

---

## 2.1 Create Document Models

### New Folder

```text
src/models/document/
```

### Files

```text
ReportDocument.ts
ReportSection.ts
```

### Example

```ts
export interface ReportDocument {
  title: string;
  sections: ReportSection[];
}
```

```ts
export interface ReportSection {
  title: string;
  body: string;
}
```

---

## 2.2 Build Test Summary Document Builder

### Current

```text
QualityReport
    ↓
Markdown Generator
```

### Target

```text
QualityReport
    ↓
TestSummaryDocumentBuilder
    ↓
ReportDocument
```

### Deliverable

Test Summary content becomes independent of output format.

---

## 2.3 Build Release Readiness Document Builder

Apply the same pattern to:

```text
Release Readiness Report
```

### Deliverable

Both major reports use:

```text
ReportDocument
```

as their output model.

---

# Phase 3 - DOCX Generation

## Objective

Create professional Word documents suitable for leadership reviews and governance meetings.

---

## 3.1 Add DOCX Infrastructure

### Recommended Library

```text
docx
```

### Reasons

- Native TypeScript support
- Actively maintained
- GitHub Actions friendly
- No Office dependency
- Easy future PDF integration

---

## Folder Structure

```text
src/document-generation/docx/

    BaseDocxRenderer.ts

    TestSummaryDocxRenderer.ts

    ReadinessDocxRenderer.ts
```

---

## 3.2 Implement Test Summary DOCX

### Flow

```text
QualityReport
    ↓
TestSummaryDocumentBuilder
    ↓
ReportDocument
    ↓
DocxRenderer
    ↓
test-summary-report.docx
```

### Output

```text
reports/test-summary/

    test-summary-report.md
    test-summary-report.docx
```

---

## 3.3 Implement Release Readiness DOCX

### Flow

```text
QualityReport
    ↓
ReadinessDocumentBuilder
    ↓
ReportDocument
    ↓
DocxRenderer
```

### Output

```text
reports/readiness/

    release-readiness.md
    release-readiness.docx
```

---

## 3.4 Leadership Formatting

Add:

- Heading styles
- Executive summary formatting
- Tables
- Status indicators
- Release metadata
- Table of contents

### Goal

Professional governance-ready outputs without introducing custom Word templates.

---

# Phase 4 - Jira Foundation

## Objective

Create a reusable Jira integration layer independent of report generation.

---

## 4.1 Jira REST Client

### Folder

```text
src/jira/client/
```

### Class

```text
JiraRestClient.ts
```

### Responsibilities

- Create issue
- Update issue
- Add comment
- Retrieve issue
- Search issues

### Explicitly Out of Scope

- Business rules
- Ticket recommendations
- Report analysis

---

## 4.2 Jira Models

### Folder

```text
src/jira/models/
```

### Example Models

```text
JiraIssue.ts
JiraIssueRequest.ts
JiraComment.ts
JiraIssueLink.ts
```

### Purpose

Represent Jira API contracts only.

---

## 4.3 Authentication

### GitHub Actions Secrets

```text
JIRA_BASE_URL

JIRA_EMAIL

JIRA_API_TOKEN
```

### Authentication Method

```text
Basic Authentication
```

using Atlassian Cloud API Tokens.

### Decision

Avoid OAuth during initial implementation.

---

# Phase 5 - Jira Issue Generation

## Objective

Generate Jira tickets based on report outcomes.

---

## 5.1 Ticket Recommendation Engine

### Folder

```text
src/jira/rules/
```

### Initial Rules

```text
HighFailureRule.ts

CoverageDropRule.ts

AutomationRegressionRule.ts
```

### Output

```ts
IssueRecommendation[]
```

Example:

```ts
{
    type: "HighFailureCount",
    severity: "High"
}
```

---

## 5.2 Jira Ticket Factory

### Folder

```text
src/jira/services/
```

### Class

```text
JiraTicketFactory.ts
```

### Purpose

Convert recommendation objects into Jira issue definitions.

---

## 5.3 Failure Investigation Tickets

### Trigger

```text
Failed Tests > Configured Threshold
```

### Example Ticket

```text
Release Failure Investigation
```

### Content

- Release version
- Failed test count
- Affected areas
- Investigation recommendation
- Confluence links

---

## 5.4 Coverage Regression Tickets

### Trigger

```text
Coverage Drop > Configured Threshold
```

### Example Ticket

```text
Coverage Regression
```

### Content

- Release version
- Previous coverage
- Current coverage
- Impact assessment
- Recommended actions

---

# Phase 6 - Jira Traceability

## Objective

Link releases, reports, investigations and actions together.

---

## Required Metadata

Every Jira issue should include:

```text
Release Version

GitHub Workflow Run

Confluence Report URL

Report Type

Assessment Outcome
```

---

## Future Enhancement

Create a Jira custom field:

```text
Release Version
```

For JQL searches such as:

```sql
project = QUALITY
AND "Release Version" = "v26.25.5"
```

---

# Phase 7 - Unified Publishing Framework

## Objective

Standardize publishing destinations.

---

## Publisher Interface

```ts
export interface ReportPublisher {
  publish(document: ReportDocument): Promise<void>;
}
```

### Implementations

```text
MarkdownPublisher

ConfluencePublisher

DocxPublisher

SharePointPublisher (Future)
```

### Benefits

Prevents:

- Report-specific publishers
- Rendering duplication
- Channel-specific business logic

---

# Recommended Delivery Schedule

## Sprint 1 - Confluence Expansion

### Deliverables

- Publish Test Summary Report
- Implement release hierarchy
- Store report page references

### Outcome

```text
All report types can be published historically and safely.
```

---

## Sprint 2 - Shared Document Model

### Deliverables

- ReportDocument model
- ReportSection model
- TestSummaryDocumentBuilder
- ReadinessDocumentBuilder

### Outcome

```text
Report content becomes renderer-independent.
```

---

## Sprint 3 - DOCX Generation

### Deliverables

- DOCX renderer infrastructure
- Test Summary DOCX
- Release Readiness DOCX

### Outcome

```text
Leadership-ready Word documents produced automatically.
```

---

## Sprint 4 - Jira Foundation

### Deliverables

- Jira REST client
- Jira models
- Authentication support
- CLI entry points

### Outcome

```text
Stable Jira integration platform.
```

---

## Sprint 5 - Jira Automation

### Deliverables

- High Failure Rule
- Coverage Drop Rule
- Jira Ticket Factory
- Automated issue creation
- Ticket update capability

### Outcome

```text
Automated quality-driven issue management.
```

---

# Success Criteria

The project will be considered complete when the following capabilities exist:

- ✅ QualityReport remains the single source of truth
- ✅ Markdown report generation
- ✅ Confluence publishing
- ✅ Historical report storage
- ✅ DOCX output generation
- ✅ Jira ticket creation
- ✅ Jira ticket updates
- ✅ Release-to-ticket traceability
- ✅ GitHub Actions compatibility
- ✅ Future PDF readiness
- ✅ Future SharePoint readiness

---

# Anti-Goals

The following should be avoided throughout implementation:

- ❌ Duplicate reporting pipelines
- ❌ Separate report content implementations
- ❌ Confluence-specific business logic
- ❌ Jira-specific report generation
- ❌ Divergent report content between formats
- ❌ Re-parsing source artifacts for integrations

The core architectural objective remains:

> Generate report content once from QualityReport and render or publish it wherever required.
