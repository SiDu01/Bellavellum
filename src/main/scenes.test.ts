import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_GRID, type Layer, type Scene, type Token } from '../shared/types.ts'
import { assetRefs, deleteScene, isScene, listScenes, loadScene, renameAssetRefs, saveFog, saveScene } from './scenes.ts'

const layer: Layer = {
  id: 'l1',
  kind: 'maps',
  name: 'cave.png',
  width: 100,
  height: 50,
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  crop: { top: 0, right: 0, bottom: 0, left: 0 },
  opacity: 1,
  blend: 'normal',
  visible: true,
  locked: false,
  grids: [],
  areas: []
}
const token: Token = { id: 't1', kind: 'tokens', name: 'orc.png', x: 50, y: 50, cells: 1, label: 'Ork', visible: true }
const scene: Scene = {
  id: 'abc-123',
  name: 'Höhle',
  layers: [layer],
  grid: DEFAULT_GRID,
  tokens: [token],
  fog: null,
  rooms: [{ id: 'r1', name: 'Halle', color: '#33aa66', squares: [[0, 0, 50], [50, 0, 50]] }],
  view: null
}
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])

function withTemp(fn: (root: string) => Promise<void>): () => Promise<void> {
  return async () => {
    const root = mkdtempSync(join(tmpdir(), 'bv-scene-'))
    try {
      await fn(root)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  }
}

test('isScene checks the shape', () => {
  assert.ok(isScene(scene))
  assert.ok(isScene({ ...scene, view: { x: 0, y: 0, width: 10, height: 10 } }))
  assert.ok(!isScene({ ...scene, id: '../evil' }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, blend: 'dissolve' }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, x: Number.NaN }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, kind: 'music' }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, locked: 'no' }] }))
  const local = { ...DEFAULT_GRID, id: 'g', rotation: 15, region: { x: 0, y: 0, width: 50, height: 50 } }
  assert.ok(isScene({ ...scene, layers: [{ ...layer, grids: [local] }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, grids: [{ ...local, region: null }] }] }))
  const area = { id: 'a', shape: 'cone', x: 0, y: 0, tx: 10, ty: 0, size: 1, visible: true }
  assert.ok(isScene({ ...scene, layers: [{ ...layer, areas: [area] }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, areas: [{ ...area, shape: 'square' }] }] }))
  const styled = { ...area, color: '#33aa00', effect: 'poison', asset: 'fire.webm', label: 'Giftlache' }
  assert.ok(isScene({ ...scene, layers: [{ ...layer, areas: [styled] }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, areas: [{ ...styled, color: 'green' }] }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, areas: [{ ...styled, effect: 'acid' }] }] }))
  assert.ok(!isScene({ ...scene, layers: [{ ...layer, areas: [{ ...styled, label: 3 }] }] }))
  assert.ok(!isScene({ ...scene, view: { x: 0 } }))
  assert.ok(!isScene({ ...scene, grid: { ...DEFAULT_GRID, size: 0 } }))
  assert.ok(!isScene({ ...scene, grid: { ...DEFAULT_GRID, type: 'triangle' } }))
  assert.ok(!isScene({ ...scene, grid: { ...DEFAULT_GRID, color: 'red"/><script>' } }))
  assert.ok(!isScene({ ...scene, tokens: [{ ...token, cells: -1 }] }))
  const fog = { enabled: true, rect: { x: 0, y: 0, width: 10, height: 10 }, revision: 3 }
  assert.ok(isScene({ ...scene, fog }))
  assert.ok(!isScene({ ...scene, fog: { ...fog, rect: { x: 0, y: 0, width: 0, height: 10 } } }))
  assert.ok(!isScene({ ...scene, fog: { ...fog, enabled: 'yes' } }))
  const room = scene.rooms[0]
  assert.ok(room)
  assert.ok(!isScene({ ...scene, rooms: [{ ...room, color: 'blue' }] }))
  assert.ok(!isScene({ ...scene, rooms: [{ ...room, squares: [[0, 0, 0]] }] }))
  assert.ok(!isScene({ ...scene, rooms: [{ ...room, squares: [[0, 0]] }] }))
  assert.ok(!isScene({ ...scene, rooms: 'none' }))
})

test(
  'fog mask is saved next to the scene and trashed with it',
  withTemp(async (data) => {
    await saveScene(data, scene)
    await saveFog(data, 'abc-123', png)
    assert.deepEqual(new Uint8Array(readFileSync(join(data, 'scenes', 'abc-123.fog.png'))), png)
    await assert.rejects(saveFog(data, 'abc-123', new Uint8Array([1, 2, 3])), /PNG/)
    await assert.rejects(saveFog(data, '../x', png))
    await deleteScene(data, 'abc-123')
    assert.ok(existsSync(join(data, 'trash', 'scenes', 'abc-123.fog.png')))
    assert.ok(!existsSync(join(data, 'scenes', 'abc-123.fog.png')))
  })
)

test(
  'scenes saved before grid and tokens existed load with defaults',
  withTemp(async (data) => {
    mkdirSync(join(data, 'scenes'))
    const { grid: _grid, tokens: _tokens, fog: _fog, rooms: _rooms, ...old } = scene
    const { locked: _locked, grids: _grids, areas: _areas, ...oldLayer } = layer
    writeFileSync(join(data, 'scenes', 'abc-123.json'), JSON.stringify({ ...old, layers: [oldLayer], grid: { size: 42 } }))
    const loaded = await loadScene(data, 'abc-123')
    assert.equal(loaded.layers[0]?.locked, true)
    assert.deepEqual(loaded.layers[0]?.grids, [])
    assert.deepEqual(loaded.layers[0]?.areas, [])
    assert.deepEqual(loaded.grid, { ...DEFAULT_GRID, size: 42 })
    assert.deepEqual(loaded.tokens, [])
    assert.equal(loaded.fog, null)
    assert.deepEqual(loaded.rooms, [])
  })
)

test(
  'save, load, list and delete',
  withTemp(async (data) => {
    await saveScene(data, scene)
    await saveScene(data, { ...scene, name: 'Höhle 2' })
    assert.deepEqual(await loadScene(data, 'abc-123'), { ...scene, name: 'Höhle 2' })
    assert.ok(!existsSync(join(data, 'scenes', 'abc-123.json.tmp')))

    writeFileSync(join(data, 'scenes', 'broken.json'), '{ nope')
    assert.deepEqual(await listScenes(data), { scenes: [{ id: 'abc-123', name: 'Höhle 2' }], broken: ['broken.json'] })

    await deleteScene(data, 'abc-123')
    assert.ok(existsSync(join(data, 'trash', 'scenes', 'abc-123.json')))
    assert.deepEqual((await listScenes(data)).scenes, [])
  })
)

test(
  'rejects invalid input',
  withTemp(async (data) => {
    mkdirSync(join(data, 'scenes'))
    await assert.rejects(saveScene(data, { ...scene, layers: 'x' }))
    await assert.rejects(loadScene(data, '../../secret'))
    await assert.rejects(deleteScene(data, '..\\x'))
    writeFileSync(join(data, 'scenes', 'other.json'), JSON.stringify(scene))
    await assert.rejects(loadScene(data, 'other'), /beschädigt/)
  })
)

test(
  'renameAssetRefs rewrites files and folders in layers, tokens and area effects',
  withTemp(async (root) => {
    const area = { id: 'a1', shape: 'burst' as const, x: 0, y: 0, tx: 1, ty: 1, size: 1, visible: true }
    const fx: Layer = { ...layer, id: 'l2', kind: 'effects', name: 'fx/fire.webm', areas: [{ ...area, asset: 'fx/fire.webm' }] }
    await saveScene(root, { ...scene, layers: [{ ...layer, name: 'Dungeons/cave.png' }, fx] })
    await saveScene(root, { ...scene, id: 'other', layers: [{ ...layer, name: 'Dungeons2/cave.png' }] })

    const changed = await renameAssetRefs(root, 'maps', 'Dungeons', 'Caves/Dungeons')
    assert.deepEqual(changed.map((s) => s.id), ['abc-123'])
    const loaded = await loadScene(root, 'abc-123')
    assert.deepEqual(loaded.layers.map((l) => l.name), ['Caves/Dungeons/cave.png', 'fx/fire.webm'])
    // A folder that only shares the prefix is untouched.
    assert.equal((await loadScene(root, 'other')).layers[0]?.name, 'Dungeons2/cave.png')

    await renameAssetRefs(root, 'effects', 'fx/fire.webm', 'fx/Feuer.webm')
    const fxLayer = (await loadScene(root, 'abc-123')).layers[1]
    assert.deepEqual([fxLayer?.name, fxLayer?.areas[0]?.asset], ['fx/Feuer.webm', 'fx/Feuer.webm'])

    await renameAssetRefs(root, 'tokens', 'orc.png', 'Monster/orc.png')
    assert.equal((await loadScene(root, 'abc-123')).tokens[0]?.name, 'Monster/orc.png')
    assert.deepEqual(await renameAssetRefs(root, 'props', 'x', 'y'), [])
  })
)

test(
  'assetRefs names the scenes that use a file or folder',
  withTemp(async (root) => {
    const fx: Layer = { ...layer, id: 'l2', kind: 'effects', name: 'smoke.webm', areas: [] }
    const area = { id: 'a1', shape: 'burst' as const, x: 0, y: 0, tx: 1, ty: 1, size: 1, visible: true, asset: 'fx/fire.webm' }
    await saveScene(root, { ...scene, layers: [{ ...layer, name: 'Dungeons/cave.png' }, { ...fx, areas: [area] }] })
    await saveScene(root, { ...scene, id: 'other', name: 'Turm', layers: [{ ...layer, name: 'Dungeons2/cave.png' }] })

    assert.deepEqual(await assetRefs(root, 'maps', 'Dungeons'), ['Höhle'])
    assert.deepEqual(await assetRefs(root, 'maps', 'Dungeons2/cave.png'), ['Turm'])
    assert.deepEqual(await assetRefs(root, 'effects', 'fx'), ['Höhle'])
    assert.deepEqual(await assetRefs(root, 'tokens', 'orc.png'), ['Höhle', 'Turm'])
    assert.deepEqual(await assetRefs(root, 'props', 'orc.png'), [])
  })
)
