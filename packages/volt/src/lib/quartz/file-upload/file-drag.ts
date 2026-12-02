import { signal } from '@angular/core';

/**
 * Drag-over bookkeeping shared by the file upload trigger and the dropzone: `true` on enter and
 * over, `false` on leaving the element (not on moving between its children) and on drop. Every
 * handler is a no-op while `disabled()` or while the owner is not accepting drops.
 */
export function createFileDrag(options: {
  host: HTMLElement;
  enabled: () => boolean;
  onOverChange: (over: boolean) => void;
  onFiles: (files: readonly File[]) => void;
}) {
  const over = signal(false);
  const set = (value: boolean) => {
    if (over() === value) return;
    over.set(value);
    options.onOverChange(value);
  };

  return {
    over: over.asReadonly(),
    enter(event: DragEvent): void {
      if (!options.enabled()) return;
      event.preventDefault();
      event.stopPropagation();
      set(true);
    },
    overElement(event: DragEvent): void {
      if (!options.enabled()) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      set(true);
    },
    leave(event: DragEvent): void {
      if (!options.enabled() || !over()) return;
      if (event.relatedTarget instanceof Node && options.host.contains(event.relatedTarget)) return;
      event.preventDefault();
      event.stopPropagation();
      set(false);
    },
    drop(event: DragEvent): void {
      if (!options.enabled()) return;
      event.preventDefault();
      set(false);
      options.onFiles(Array.from(event.dataTransfer?.files ?? []));
    },
  };
}
