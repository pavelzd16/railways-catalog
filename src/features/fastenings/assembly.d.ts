export interface Marker {
  x: number
  y: number
  key: number
}
export interface Marks {
  cand: Record<number, Marker>[]
  width: number
}
export interface Viewer {
  labels(value: boolean): void
  show(slug: string, key: number, fraction: number): void
  fraction(value: number): void
  isolate(key: number | false): void
  select(key: number): void
  zoom(diff: number): void
  reset(): void
  front(): void
  dispose(): void
}
export function assembly(
  el: HTMLElement,
  outlines: Record<number, number[][]>,
  pick: (n: number) => void,
  onMarks: (marks: Marks | null) => void,
): Viewer
