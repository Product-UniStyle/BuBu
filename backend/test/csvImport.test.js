import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CSV_COLUMNS, buildPreview, csvCell, parseCsv, parsePacks, productsToCsv, readPackColumns, rowsToObjects, templateCsv,
} from '../src/lib/csvImport.js'

test('parseCsv handles quotes, commas and newlines inside cells', () => {
  const rows = parseCsv('slug,name_en\r\none,"Hello, world"\r\ntwo,"Line\nbreak"\r\nthree,"say ""hi"""')
  assert.deepEqual(rows, [['slug', 'name_en'], ['one', 'Hello, world'], ['two', 'Line\nbreak'], ['three', 'say "hi"']])
})

test('the old packs cell still parses key:units:priceAED:size and optional compare-at price', () => {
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

const dino = () => ({
  slug: 'dino', name: { en: 'Dino', ar: '' }, category: 'fruit-bites', stock: 10, tags: [], images: [],
  packs: [{ key: '1', label: { en: '1 pouch', ar: 'عبوة' }, units: 1, priceFils: 900, size: '40 g', compareAtFils: null }],
})
const preview = (csv, existing = []) => buildPreview({ rows: rowsToObjects(parseCsv(csv)), existingProducts: existing })

test('the template has four columns per pack and no packs column', () => {
  assert.ok(!CSV_COLUMNS.includes('packs'))
  for (const f of ['units', 'price', 'size', 'old_price']) {
    assert.ok(CSV_COLUMNS.includes(`pack1_${f}`))
    assert.ok(CSV_COLUMNS.includes(`pack4_${f}`))
  }
})

test('pack columns create packs keyed by units, with prices in fils and labels filled in', () => {
  const p = preview('slug,name_en,category,pack1_units,pack1_price,pack1_size,pack1_old_price,pack2_units,pack2_price,pack2_size,pack2_old_price\n'
    + 'mango,Mango,fruit-bites,1,9,40 g,,3,25,120 g,27\n')
  assert.equal(p.rows[0].action, 'create')
  const packs = p._write[0].doc.packs
  assert.deepEqual(packs.map(({ label, ...rest }) => rest), [
    { key: '1', units: 1, priceFils: 900, size: '40 g', compareAtFils: null },
    { key: '3', units: 3, priceFils: 2500, size: '120 g', compareAtFils: 2700 },
  ])
  assert.equal(packs[1].label.en, '3 packs')
  assert.equal(p._write[0].doc.active, true)
})

test('blank pack slots are skipped and blank pack columns keep the current packs', () => {
  const gap = readPackColumns({ pack1_units: '', pack1_price: '', pack2_units: '2', pack2_price: '15' })
  assert.deepEqual(gap, [{ units: 2, priceFils: 1500, size: '', compareAtFils: null }])
  assert.equal(readPackColumns({ pack1_units: '', pack1_price: '' }), null)
  const p = preview('slug,flavour,pack1_units,pack1_price\ndino,Mango,,\n', [dino()])
  assert.deepEqual(p.rows[0].changes, ['flavour'])
})

test('changing a price keeps the pack key and its label', () => {
  const p = preview('slug,pack1_units,pack1_price,pack1_size\ndino,1,10,40 g\n', [dino()])
  assert.equal(p.rows[0].action, 'update')
  assert.deepEqual(p.rows[0].changes, ['packs'])
  assert.deepEqual(p._write[0].patch.packs[0], {
    key: '1', units: 1, priceFils: 1000, size: '40 g', compareAtFils: null, label: { en: '1 pouch', ar: 'عبوة' },
  })
})

test('a new pack never takes a key an existing pack already uses', () => {
  const existing = { ...dino(), packs: [{ key: '6', label: { en: 'Box', ar: '' }, units: 1, priceFils: 900, size: '', compareAtFils: null }] }
  const p = preview('slug,pack1_units,pack1_price,pack2_units,pack2_price\ndino,1,9,6,50\n', [existing])
  assert.deepEqual(p._write[0].patch.packs.map(x => x.key), ['6', '6-2'])
})

test('bad pack columns are rejected with a readable message', () => {
  assert.throws(() => readPackColumns({ pack1_units: '0', pack1_price: '9' }), /pack1_units/)
  assert.throws(() => readPackColumns({ pack2_units: '3', pack2_price: '' }), /pack2_price/)
  assert.throws(() => readPackColumns({ pack1_units: '1', pack1_price: 'cheap' }), /pack1_price/)
  assert.throws(() => readPackColumns({ pack1_units: '1', pack1_price: '9', pack1_old_price: 'x' }), /pack1_old_price/)
  const both = preview('slug,packs,pack1_units,pack1_price\ndino,1:1:9:40 g,1,9\n', [dino()])
  assert.match(both.rows[0].reason, /not both/)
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
  const rows = rowsToObjects(parseCsv('slug,name_en,category,pack1_units,pack1_price\nnew-one,A,fruit-bites,1,9\nnew-one,B,fruit-bites,1,9\n'))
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
  assert.match(csv.split('\r\n')[0], /pack2_old_price/)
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

test('a new category in the file is listed to be created, with a name made from it', () => {
  const p = buildPreview({
    rows: rowsToObjects(parseCsv('slug,name_en,category\nnew-puff,Puff,Veggie Puff\nnew-puff-2,Puff 2,veggie-puff\n')),
    existingCategories: ['fruit-bites'],
  })
  assert.equal(p.counts.error, 0)
  assert.equal(p._write[0].doc.category, 'veggie-puff')
  assert.deepEqual(p.newCategories, [{ key: 'veggie-puff', name: 'Veggie Puff' }])
})

test('a category already in the list is not created again', () => {
  const p = buildPreview({
    rows: rowsToObjects(parseCsv('slug,name_en,category\nnew-bites,Bites,fruit-bites\n')),
    existingCategories: ['fruit-bites'],
  })
  assert.deepEqual(p.newCategories, [])
})

test('a category that looks like a typo of an existing one is an error, not a new category', () => {
  const p = buildPreview({
    rows: rowsToObjects(parseCsv('slug,name_en,category\nnew-puf,Puff,veggie-puf\nnew-bite,Bite,fruit-bite\n')),
    existingCategories: ['veggie-puff', 'fruit-bites'],
  })
  assert.equal(p.counts.error, 2)
  assert.match(p.rows[0].reason, /Did you mean "veggie-puff"/)
  assert.match(p.rows[1].reason, /Did you mean "fruit-bites"/)
  assert.deepEqual(p.newCategories, [])
})

test('unsafe category text becomes a safe code', () => {
  const p = buildPreview({
    rows: rowsToObjects(parseCsv('slug,name_en,category\nchips,Chips,fruit-&-veggie-chips\n')),
    existingCategories: [],
  })
  assert.equal(p._write[0].doc.category, 'fruit-veggie-chips')
})

test('export adds image5 and more when needed, and re-import keeps every photo', () => {
  const record = {
    slug: 'five-pics', name: { en: 'Five', ar: '' }, category: 'fruit-bites', stock: 1, tags: [],
    images: ['a.png', 'b.png', 'c.png', 'd.png', 'e.png'],
    packs: [{ key: '1', label: { en: '1 pouch', ar: '' }, units: 1, priceFils: 900, size: '', compareAtFils: null }],
  }
  const csv = productsToCsv([record])
  assert.match(csv.split('\r\n')[0], /image4,image5/)
  const p = buildPreview({ rows: rowsToObjects(parseCsv(csv)), existingProducts: [record], existingCategories: ['fruit-bites'] })
  assert.equal(p.rows[0].action, 'skip')
})

test('image columns are read in number order, so image10 comes after image9', () => {
  const header = Array.from({ length: 10 }, (_, i) => `image${i + 1}`).join(',')
  const cells = Array.from({ length: 10 }, (_, i) => `p${i + 1}.png`).join(',')
  const p = buildPreview({ rows: rowsToObjects(parseCsv(`slug,name_en,category,${header}\nten,Ten,fruit-bites,${cells}\n`)), existingCategories: ['fruit-bites'] })
  assert.deepEqual(p._write[0].doc.images, Array.from({ length: 10 }, (_, i) => `p${i + 1}.png`))
})

test('the template has every column and its example row imports cleanly, hidden from the store', () => {
  const csv = templateCsv('fruit-bites')
  assert.ok(csv.startsWith('\uFEFF'))
  const rows = parseCsv(csv)
  assert.deepEqual(rows[0], CSV_COLUMNS)
  assert.equal(rows.length, 2)
  const p = buildPreview({ rows: rowsToObjects(rows), existingCategories: ['fruit-bites'] })
  assert.equal(p.counts.error, 0)
  assert.equal(p.rows[0].action, 'create')
  assert.equal(p._write[0].doc.active, false)
  assert.equal(p._write[0].doc.packs.length, 2)
  assert.equal(p._write[0].doc.name.ar, 'قطع المانجو')
  assert.deepEqual(p.newCategories, [])
})
