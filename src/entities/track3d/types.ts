import type { Group } from 'three'
export type TrackItem = {
  sku: string
  title: string
  subcategorySlug: string
  condition: 'new'
  family: 'wood' | 'concrete' | 'turnout'
}
export type TrackView = {
  title: string
  description: string
  build: () => Group
  camera: [number, number, number]
  action?: { start: string; end: string; apply: (group: Group, fraction: number) => void }
}
export type TrackDesign = {
  facts: [string, string][]
  note: string
  views: TrackView[]
}
