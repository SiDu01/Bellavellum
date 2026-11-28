import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Asset, LibraryList } from '../../shared/types.ts'
import { browse } from './browse.ts'

const asset = (kind: Asset['kind'], name: string): Asset => ({ kind, name, url: name }) as Asset
const list: LibraryList = {
  assets: [asset('maps', 'Höhle.png'), asset('maps', 'Dungeons/Burg.png'), asset('maps', 'Dungeons/Tiefe Höhle.jpg'), asset('tokens', 'Höhlenbär.png')],
  folders: [
    { kind: 'maps', path: 'Dungeons' },
    { kind: 'maps', path: 'Archiv' }
  ]
}
const names = (r: { assets: Asset[] }) => r.assets.map((a) => a.name)

test('browse shows the folder, sorted either way', () => {
  assert.deepEqual(browse(list, 'maps', '', '', false).folders, ['Archiv', 'Dungeons'])
  assert.deepEqual(browse(list, 'maps', '', '', true).folders, ['Dungeons', 'Archiv'])
  assert.deepEqual(names(browse(list, 'maps', 'Dungeons', '', false)), ['Dungeons/Burg.png', 'Dungeons/Tiefe Höhle.jpg'])
})

test('browse searches file names in the whole category, ignoring case', () => {
  const found = browse(list, 'maps', 'Dungeons', ' höhle ', false)
  assert.deepEqual(names(found), ['Höhle.png', 'Dungeons/Tiefe Höhle.jpg'])
  assert.deepEqual(found.folders, [])
  // Folder names do not match, only the file's own name.
  assert.deepEqual(names(browse(list, 'maps', '', 'dungeons', false)), [])
})
