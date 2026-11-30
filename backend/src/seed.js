import 'dotenv/config'
import { connectDb, disconnectDb } from './lib/db.js'
import Product from './models/Product.js'
import Coupon from './models/Coupon.js'

const FRUIT_NUTRITION = {
  energy: '68 kcal', fat: '0.1 g', carbohydrate: '16.2 g', sugars: '11.4 g (from fruit)',
  fibre: '1.4 g', protein: '0.3 g', salt: '0.01 g',
}
const CRACKER_NUTRITION = {
  energy: '92 kcal', fat: '2.6 g', carbohydrate: '14.8 g', sugars: '1.1 g',
  fibre: '1.9 g', protein: '2.4 g', salt: '0.18 g',
}
const STORAGE = {
  en: 'Store in a cool, dry place, away from direct sunlight. Best before date on the pack.',
  ar: 'يُحفظ في مكان جاف وبارد بعيدًا عن أشعة الشمس. تاريخ الصلاحية على العبوة.',
}

const DEF_PACKS = [
  { key: '1', label: { en: '1 pouch', ar: 'عبوة واحدة' }, size: '40 g', units: 1, mult: 1 },
  { key: '6', label: { en: 'Box of 6', ar: 'صندوق من 6' }, size: '6 × 40 g', units: 6, mult: 5.5 },
  { key: '12', label: { en: 'Box of 12', ar: 'صندوق من 12' }, size: '12 × 40 g', units: 12, mult: 10 },
]
const LUNCH_PACKS = [
  { key: '1', label: { en: '1 week', ar: 'أسبوع واحد' }, size: '5 packs', units: 5, mult: 1 },
  { key: '4', label: { en: '4 weeks', ar: '4 أسابيع' }, size: '20 packs', units: 20, mult: 3.6 },
]

const packs = (list, price, was) => list.map(p => ({
  key: p.key,
  label: p.label,
  size: p.size,
  units: p.units,
  priceFils: Math.round(price * p.mult * 100),
  compareAtFils: was ? Math.round(was * p.mult * 100) : null,
}))

const images = (img, mascot) => [`/uploads/seed/${img}`, '/uploads/seed/range.jpg', `/uploads/seed/${mascot}`]

const SEED = [
  {
    slug: 'dino',
    name: { en: 'Dino Mango Fruit Bites', ar: 'قطع فواكه بالمانجو على شكل ديناصور' },
    description: {
      en: 'Chewy dinosaur-shaped bites made from real mango purée. Soft enough for toddlers, fun enough for big kids, and the right size for a lunchbox pocket.',
      ar: 'قطع مطاطية على شكل ديناصور مصنوعة من هريس المانجو الطبيعي. طرية للأطفال الصغار وممتعة للأكبر سنًا.',
    },
    category: 'fruit-bites',
    flavour: 'Mango',
    mascot: 'Dino',
    color: '#ffd23f',
    ingredients: {
      en: 'Mango purée (62%), apple purée concentrate, rice flour, pectin, lemon juice concentrate, natural flavour.',
      ar: '',
    },
    allergen: { en: 'Made in a facility that also handles wheat and milk.', ar: '' },
    tags: ['No added sugar', 'Real fruit', 'Vegan', 'Halal'],
    images: images('dino.jpg', 'm-dino.jpg'),
    packs: packs(DEF_PACKS, 9, null),
    nutrition: FRUIT_NUTRITION,
    storage: STORAGE,
    ageYears: 1,
    stock: 120,
    best: true,
  },
  {
    slug: 'lion',
    name: { en: 'Berry Lions Fruit Bites', ar: 'قطع فواكه بالتوت على شكل أسد' },
    description: {
      en: 'Little lion faces made from strawberry, raspberry and blueberry. A roaring good snack after school or on the way to practice.',
      ar: '',
    },
    category: 'fruit-bites',
    flavour: 'Mixed berry',
    mascot: 'Lion',
    color: '#d81f5f',
    ingredients: {
      en: 'Apple purée concentrate, strawberry purée (18%), raspberry purée (10%), blueberry purée (6%), pectin, black carrot concentrate.',
      ar: '',
    },
    allergen: { en: 'Made in a facility that also handles wheat and milk.', ar: '' },
    tags: ['No added sugar', 'Real fruit', 'Vegan', 'Halal'],
    images: images('lion.jpg', 'm-lion.jpg'),
    packs: packs(DEF_PACKS, 9, 11),
    nutrition: FRUIT_NUTRITION,
    storage: STORAGE,
    ageYears: 1,
    stock: 120,
    best: true,
  },
  {
    slug: 'star',
    name: { en: 'Star Crunch Baked Crackers', ar: 'مقرمشات مخبوزة على شكل نجوم' },
    description: {
      en: 'Golden star crackers, baked not fried, with whole wheat and a light pinch of salt. Great on their own or with hummus.',
      ar: '',
    },
    category: 'baked-crackers',
    flavour: 'Lightly salted',
    mascot: 'Star',
    color: '#3fb8e0',
    ingredients: {
      en: 'Whole wheat flour (55%), wheat flour, sunflower oil, oat flour, sea salt, raising agent.',
      ar: '',
    },
    allergen: { en: 'Contains wheat and oats (gluten).', ar: '' },
    tags: ['Baked not fried', 'Whole grain', 'Halal'],
    images: images('star.jpg', 'm-star.jpg'),
    packs: packs(DEF_PACKS, 8, null),
    nutrition: CRACKER_NUTRITION,
    storage: STORAGE,
    ageYears: 3,
    stock: 120,
    best: false,
  },
  {
    slug: 'animal',
    name: { en: 'Animal Crunch Baked Crackers', ar: 'مقرمشات مخبوزة على شكل حيوانات' },
    description: {
      en: 'Elephants, lions and hippos in every pouch. Lightly sweetened with honey and baked until crunchy.',
      ar: '',
    },
    category: 'baked-crackers',
    flavour: 'Honey wheat',
    mascot: 'Giraffe & Elephant',
    color: '#9fd67a',
    ingredients: {
      en: 'Whole wheat flour (50%), wheat flour, sunflower oil, honey (4%), oat flour, sea salt, raising agent.',
      ar: '',
    },
    allergen: {
      en: 'Contains wheat and oats (gluten). Not suitable for children under 12 months (honey).',
      ar: '',
    },
    tags: ['Baked not fried', 'Whole grain', 'Halal'],
    images: images('animal.jpg', 'm-elephant.jpg'),
    packs: packs(DEF_PACKS, 8, null),
    nutrition: CRACKER_NUTRITION,
    storage: STORAGE,
    ageYears: 3,
    stock: 120,
    best: true,
  },
  {
    slug: 'letters',
    name: { en: 'Fruit Letter Rolls', ar: 'لفائف الفواكه بالأحرف' },
    description: {
      en: 'Unroll, read, eat. Fruit leather rolls printed with letters, made from mango, strawberry and dates.',
      ar: '',
    },
    category: 'fruit-rolls',
    flavour: 'Mango, berry & date',
    mascot: 'ABC',
    color: '#b48be0',
    ingredients: {
      en: 'Date paste (40%), mango purée (30%), strawberry purée (20%), apple purée, lemon juice concentrate.',
      ar: '',
    },
    allergen: { en: 'Made in a facility that also handles wheat and milk.', ar: '' },
    tags: ['No added sugar', 'Real fruit', 'Vegan', 'Halal'],
    images: images('letters.jpg', 'm-giraffe.jpg'),
    packs: packs(DEF_PACKS, 10, null),
    nutrition: FRUIT_NUTRITION,
    storage: STORAGE,
    ageYears: 1,
    stock: 120,
    best: false,
  },
  {
    slug: 'lunchbox',
    name: { en: '5-Day Lunchbox Multipack', ar: 'عبوة وجبات المدرسة لمدة 5 أيام' },
    description: {
      en: 'One snack pack for every school day, Monday to Friday. Includes Dino Mango, Berry Lions, Star Crunch, Animal Crunch and Fruit Letter Rolls.',
      ar: '',
    },
    category: 'multipacks',
    flavour: 'Assorted',
    mascot: 'Bear',
    color: '#3fb8e0',
    ingredients: { en: 'See individual snacks. 5 × 25 g packs.', ar: '' },
    allergen: { en: 'Contains wheat and oats (gluten) in the cracker packs.', ar: '' },
    tags: ['5 snacks', 'School-safe (nut free)', 'Halal'],
    images: images('lunchbox.jpg', 'm-bear.jpg'),
    packs: packs(LUNCH_PACKS, 39, 45),
    nutrition: FRUIT_NUTRITION,
    storage: STORAGE,
    ageYears: 1,
    stock: 60,
    best: true,
  },
]

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is missing')
  process.exit(1)
}

await connectDb(uri)

for (const item of SEED) {
  const existing = await Product.findOne({ slug: item.slug })
  if (existing) {
    const { stock, ...rest } = item
    existing.set(rest)
    await existing.save()
    console.log(`updated ${item.slug} (stock kept at ${existing.stock})`)
  } else {
    await Product.create(item)
    console.log(`created ${item.slug} with stock ${item.stock}`)
  }
}

await Coupon.updateOne(
  { code: 'BUBU10' },
  { $set: { percent: 10, active: true, expiresAt: null, usageLimit: 1000 } },
  { upsert: true },
)
console.log('coupon BUBU10 ready (10% off, 1000 uses)')

const count = await Product.countDocuments()
console.log(`products in database: ${count}`)
await disconnectDb()
