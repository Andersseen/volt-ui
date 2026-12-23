/**
 * How a catalog card shows an entry in its 16:9 frame. Authored next to the entry's other metadata,
 * because only a person can say which part of a section is worth showing.
 */
export interface PreviewFrame {
  /**
   * `crop`: at least as tall as the frame; it starts at the top and is cut at the bottom.
   * `crop-end`: the same from its bottom edge, for a section that arrives somewhere.
   * `center`: shorter; it is shown whole, in the middle of the frame.
   */
  readonly fit: 'crop' | 'crop-end' | 'center';
  /** Width in px the entry is laid out at before it is scaled. Narrower shows it larger, wider shows more. */
  readonly width: number;
}

export const DEFAULT_FRAME: PreviewFrame = { fit: 'crop', width: 1180 };
