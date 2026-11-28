import { baseOf, parentOf } from '../../shared/assetPaths.ts'
import type { Asset, AssetKind, LibraryList } from '../../shared/types.ts'

/** Subfolders and assets directly in `folder` ('' is the category's top level). */
export function inFolder(list: LibraryList, kind: AssetKind, folder: string): { folders: string[]; assets: Asset[] } {
  return {
    folders: list.folders.filter((f) => f.kind === kind && parentOf(f.path) === folder).map((f) => f.path),
    assets: list.assets.filter((a) => a.kind === kind && parentOf(a.name) === folder)
  }
}

/**
 * What a library view shows: the folder's contents, or with a query every file of the category whose name
 * contains it, in all subfolders. Sorted by name, `desc` reverses it.
 */
export function browse(list: LibraryList, kind: AssetKind, folder: string, query: string, desc: boolean): { folders: string[]; assets: Asset[] } {
  const q = query.trim().toLowerCase()
  const shown = q
    ? { folders: [], assets: list.assets.filter((a) => a.kind === kind && baseOf(a.name).toLowerCase().includes(q)) }
    : inFolder(list, kind, folder)
  const order = (a: string, b: string) => (desc ? -1 : 1) * baseOf(a).localeCompare(baseOf(b))
  return {
    folders: [...shown.folders].sort(order),
    assets: [...shown.assets].sort((a, b) => order(a.name, b.name))
  }
}
