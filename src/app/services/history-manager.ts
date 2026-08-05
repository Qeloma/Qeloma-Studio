import { Injectable, signal, computed } from '@angular/core';
import { EditNode } from '../../core/edit-graph';

export interface HistoryAction {
  id: string;
  type: string;
  description: string;
  timestamp: Date;
  beforeNodes: EditNode[];
  afterNodes: EditNode[];
}

@Injectable({
  providedIn: 'root',
})
export class HistoryManagerService {
  private readonly actions = signal<HistoryAction[]>([]);
  private readonly pointer = signal<number>(-1);

  readonly canUndo = computed(() => this.pointer() >= 0);
  readonly canRedo = computed(() => this.pointer() < this.actions().length - 1);

  readonly currentUndoAction = computed(() => {
    const idx = this.pointer();
    return idx >= 0 ? this.actions()[idx] : null;
  });

  readonly currentRedoAction = computed(() => {
    const idx = this.pointer();
    const list = this.actions();
    return idx + 1 < list.length ? list[idx + 1] : null;
  });

  readonly undoLabel = computed(() => {
    const act = this.currentUndoAction();
    return act ? `Undo: ${act.description}` : 'Undo (Ctrl+Z)';
  });

  readonly redoLabel = computed(() => {
    const act = this.currentRedoAction();
    return act ? `Redo: ${act.description}` : 'Redo (Ctrl+Y)';
  });

  recordAction(
    type: string,
    description: string,
    beforeNodes: EditNode[],
    afterNodes: EditNode[]
  ): void {
    const newAction: HistoryAction = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type,
      description,
      timestamp: new Date(),
      beforeNodes: JSON.parse(JSON.stringify(beforeNodes)),
      afterNodes: JSON.parse(JSON.stringify(afterNodes)),
    };

    // Trim redo history
    const currentList = this.actions().slice(0, this.pointer() + 1);
    const updatedList = [...currentList, newAction];

    // Cap history at 50 steps
    if (updatedList.length > 50) {
      updatedList.shift();
    }

    this.actions.set(updatedList);
    this.pointer.set(updatedList.length - 1);
  }

  undo(): EditNode[] | null {
    if (!this.canUndo()) return null;

    const action = this.actions()[this.pointer()];
    this.pointer.update((p) => p - 1);
    return JSON.parse(JSON.stringify(action.beforeNodes));
  }

  redo(): EditNode[] | null {
    if (!this.canRedo()) return null;

    const nextPointer = this.pointer() + 1;
    const action = this.actions()[nextPointer];
    this.pointer.set(nextPointer);
    return JSON.parse(JSON.stringify(action.afterNodes));
  }

  reset(initialNodes: EditNode[] = []): void {
    if (initialNodes.length > 0) {
      const initialAction: HistoryAction = {
        id: `act_${Date.now()}`,
        type: 'INITIAL',
        description: 'Initial Project State',
        timestamp: new Date(),
        beforeNodes: [],
        afterNodes: JSON.parse(JSON.stringify(initialNodes)),
      };
      this.actions.set([initialAction]);
      this.pointer.set(0);
    } else {
      this.actions.set([]);
      this.pointer.set(-1);
    }
  }
}
