import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPreview, csvCell, parseCsv, parsePacks, productsToCsv, rowsToObjects,
} from '../src/lib/csvImport.js'

test('parseCsv handles quotes, commas and newlines inside cells', () => {
  const rows = parseCsv('slug,name_en\r\none,"Hello, world"\r\ntwo,"Line\nbreak"\r\nthree,"say ""hi"""')
  assert.deepEqual(rows, [['slug', 'name_en'], ['one', 'Hello, world'], ['two', 'Line\nbreak'], ['three', 'say "hi"']])
})

test('packs use key:units:priceAED:size and optional compare-at price', () => {
  assert.deepEqual(parsePacks('1:1:9:40 g|6:6:50:6 x 40 g:55'), [
    { key: '1', units: 1, priceFils: 900, size: '40 g', compareAtFils: null },
    { key: '6', units: 6, priceFils: 5000, size: '6 x 40 g', compareAtFils: 5500 },
  ])
})

test('bad pack cells are rejected with a readable message', () => {
  assert.throws(() => parsePacks('1:1'), /key:units:priceAED:size/)
  assert.throws(() => parsePacks('1:0:9:40 g'), /units/)
  assert.throws(() => parsePacks('1:1:cheap:40 g'), /price/)
  assert.throws(() => parsePacks('1:1:9:40 g|1:2:10:80 g'), /twice/)
})

test('a blank stock cell never resets stock', () => {
  const existing = {
    slug: 'dino', name: { en: 'Dino', ar: '' }, category: 'fruit-bites', stock: 42,
    packs: [{ key: '1', label: { en: '1 pouch', ar: '' }, units: 1, priceFils: 900, size: '40 g', compareAtFils: null }],
    tags: [], images: [],
  }
  const rows = rowsToObjects(parseCsv('slug,name_en,stock\ndino,Dino,\n'))
  const preview = buildPreview({ rows, existingProducts: [existing] })
  assert.equal(preview.rows[0].action, 'skip')
  assert.equal(preview.rows[0].reason, 'No changes')
})

test('duplicate slugs in one file are errors, not renames', () => {
  const rows = rowsToObjects(parseCsv('slug,name_en,category,packs\nnew-one,A,fruit-bites,1:1:9:40 g\nnew-one,B,fruit-bites,1:1:9:40 g\n'))
  const preview = buildPreview({ rows, existingProducts: [] })
  assert.equal(preview.counts.error, 1)
  assert.equal(preview.rows[1].reason, 'duplicate slug in this file')
})

test('new products need a name, category and packs', () => {
  const rows = rowsToObjects(parseCsv('slug,name_en,category,packs\nnew-two,,fruit-bites,\n'))
  const preview = buildPreview({ rows, existingProducts: [] })
  assert.equal(preview.rows[0].action, 'error')
  assert.match(preview.rows[0].reason, /name_en is required/)
})

test('a blank slug is filled in from name_en, and a product with no packs is created inactive', () => {
  const rows = rowsToObjects(parseCsv('slug,name_en,category\n,Dino Mango Fruit Bites,fruit-bites\n'))
  const preview = buildPreview({ rows, existingProducts: [] })
  assert.equal(preview.rows[0].action, 'create')
  assert.equal(preview.rows[0].slug, 'dino-mango-fruit-bites')
  assert.equal(preview._write[0].doc.active, false)
})

test('update rows list exactly what changes', () => {
  const existing = {
    slug: 'dino', name: { en: 'Dino', ar: '' }, category: 'fruit-bites', stock: 10,
    packs: [{ key: '1', label: { en: '1 pouch', ar: '' }, units: 1, priceFils: 900, size: '40 g', compareAtFils: null }],
    tags: [], images: [], flavour: '',
  }
  const rows = rowsToObjects(parseCsv('slug,name_en,stock,flavour\ndino,Dino Mango,11,Mango\n'))
  const preview = buildPreview({ rows, existingProducts: [existing] })
  assert.equal(preview.rows[0].action, 'update')
  assert.deepEqual(preview.rows[0].changes.sort(), ['flavour', 'name.en', 'stock'])
})

test('export is formula-injection safe and round trips without changes', () => {
  const record = {
    slug: 'dino',
    name: { en: '=Dino Mango', ar: 'دينو' },
    description: { en: 'Chewy, fun', ar: '' },
    ingredients: { en: 'Mango', ar: '' },
    allergen: { en: 'None', ar: '' },
    storage: { en: 'Cool and dry', ar: '' },
    category: 'fruit-bites', flavour: 'Mango', mascot: 'Dino', color: '#ffd23f',
    tags: ['Halal', 'Real fruit'],
    images: ['/uploads/seed/dino.jpg', '/uploads/seed/range.jpg'],
    packs: [
      { key: '1', label: { en: '1 pouch', ar: 'عبوة' }, units: 1, priceFils: 900, size: '40 g', compareAtFils: null },
      { key: '6', label: { en: 'Box of 6', ar: 'صندوق' }, units: 6, priceFils: 5000, size: '6 x 40 g', compareAtFils: 5500 },
    ],
    nutrition: { energy: '68 kcal', fat: '0.1 g', carbohydrate: '16.2 g', sugars: '11.4 g', fibre: '1.4 g', protein: '0.3 g', salt: '0.01 g' },
    stock: 15, best: true, active: true,
  }
  const csv = productsToCsv([record])
  assert.match(csv, /'=Dino Mango/)
  assert.match(csv, /"Chewy, fun"/)
  const rows = rowsToObjects(parseCsv(csv))
  const preview = buildPreview({ rows, existingProducts: [record] })
  assert.equal(preview.counts.error, 0)
  assert.equal(preview.counts.update, 0)
  assert.equal(preview.rows[0].action, 'skip')
})

test('csvCell quotes only when needed', () => {
  assert.equal(csvCell('plain'), 'plain')
  assert.equal(csvCell('a,b'), '"a,b"')
  assert.equal(csvCell('+971'), "'+971")
  assert.equal(csvCell(0), '0')
})
