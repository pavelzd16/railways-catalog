import type { Group, Vector3 } from 'three'

export function fasteningParts(id: string, outline: number[][]): {
  root: Group
  parts: { n: number; obj: Group; base: Vector3; diff: Vector3 }[]
}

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
