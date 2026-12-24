export interface ConfluencePage {
  id: string;

  title: string;

  spaceId?: string;

  /**
   * Parent page ID.
   * Used to distinguish investigation pages with identical titles
   * under different weekly runs.
   */
  parentId?: string;

  version: {
    number: number;
  };
}

export interface ConfluencePageUpdate {
  id: string;

  title: string;

  version: number;

  content: string;
}
