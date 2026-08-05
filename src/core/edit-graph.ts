export interface EditNode {
  id: string;
  capabilityId: string;
  params: Record<string, unknown>;
  range?: { fromMs: number; toMs: number }; // video only
  enabled: boolean;
  locked?: boolean;
  customName?: string;
}

export interface AssetRef {
  name: string;
  type: string;
  blobUrl: string;
  width: number;
  height: number;
  sizeBytes?: number;
}

export interface Project {
  id: string;
  name: string;
  kind: 'photo' | 'video';
  asset: AssetRef;
  graph: EditNode[]; // ordered non-destructive edit stack
  createdAt: string;
  updatedAt: string;
}

export function createEditNode(
  capabilityId: string,
  params: Record<string, unknown>,
  enabled = true
): EditNode {
  return {
    id: `node_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    capabilityId,
    params: { ...params },
    enabled,
  };
}

export function cloneGraph(graph: EditNode[]): EditNode[] {
  return graph.map((node) => ({
    ...node,
    params: JSON.parse(JSON.stringify(node.params)),
    range: node.range ? { ...node.range } : undefined,
    locked: node.locked,
    customName: node.customName,
  }));
}

export class GraphHistory {
  private past: EditNode[][] = [];
  private present: EditNode[] = [];
  private future: EditNode[][] = [];

  constructor(initialGraph: EditNode[] = []) {
    this.present = cloneGraph(initialGraph);
  }

  get current(): EditNode[] {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  push(newGraph: EditNode[]): void {
    this.past.push(cloneGraph(this.present));
    this.present = cloneGraph(newGraph);
    this.future = [];
  }

  undo(): EditNode[] | null {
    if (!this.canUndo) return null;
    const previous = this.past.pop()!;
    this.future.unshift(cloneGraph(this.present));
    this.present = previous;
    return cloneGraph(this.present);
  }

  redo(): EditNode[] | null {
    if (!this.canRedo) return null;
    const next = this.future.shift()!;
    this.past.push(cloneGraph(this.present));
    this.present = next;
    return cloneGraph(this.present);
  }

  reset(graph: EditNode[] = []): void {
    this.past = [];
    this.present = cloneGraph(graph);
    this.future = [];
  }
}
