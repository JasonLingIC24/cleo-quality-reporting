export interface ReleaseTestPlan {
  releaseVersion: string;

  releaseDate: string;

  githubRunId: number;

  manualWorkbooks: ReleaseWorkbook[];
}

export interface ReleaseWorkbook {
  workbookId: string;

  owner?: string;

  required?: boolean;

  reason?: string;
}
