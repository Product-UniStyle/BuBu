import animalImg from '../assets/animal.jpg'
import dinoImg from '../assets/dino.jpg'
import lettersImg from '../assets/letters.jpg'
import lionImg from '../assets/lion.jpg'
import lunchboxImg from '../assets/lunchbox.jpg'
import mBearImg from '../assets/m-bear.jpg'
import mDinoImg from '../assets/m-dino.jpg'
import mElephantImg from '../assets/m-elephant.jpg'
import mGiraffeImg from '../assets/m-giraffe.jpg'
import mLionImg from '../assets/m-lion.jpg'
import mStarImg from '../assets/m-star.jpg'
import rangeImg from '../assets/range.jpg'
import starImg from '../assets/star.jpg'
import { packPrice } from '../lib/pricing'

export const IMGS: Record<string, string> = {
  'animal.jpg': animalImg,
  'dino.jpg': dinoImg,
  'letters.jpg': lettersImg,
  'lion.jpg': lionImg,
  'lunchbox.jpg': lunchboxImg,
  'm-bear.jpg': mBearImg,
  'm-dino.jpg': mDinoImg,
  'm-elephant.jpg': mElephantImg,
  'm-giraffe.jpg': mGiraffeImg,
  'm-lion.jpg': mLionImg,
  'm-star.jpg': mStarImg,
  'range.jpg': rangeImg,
  'star.jpg': starImg,
}

export type Product = {
  id: string; name: string; ar: string; cat: string; catName: string; flavour: string; mascot: string
  img: string; color: string; price: number; was: number | null; rating: number; reviews: number
  best: boolean; desc: string; ing: string; allergen: string; tags: string[]
}
export type Pack = { k: string; l: string; s: string; m: number }

export const P: Product[] = [
 {id:'dino',name:'Dino Mango Fruit Bites',ar:'قطع فواكه بالمانجو على شكل ديناصور',cat:'fruit-bites',catName:'Fruit Bites',flavour:'Mango',mascot:'Dino',img:'dino.jpg',color:'#ffd23f',price:9,was:null,rating:4.8,reviews:212,best:true,
  desc:'Chewy dinosaur-shaped bites made from real mango purée. Soft enough for toddlers, fun enough for big kids, and the right size for a lunchbox pocket.',
  ing:'Mango purée (62%), apple purée concentrate, rice flour, pectin, lemon juice concentrate, natural flavour.',allergen:'Made in a facility that also handles wheat and milk.',
  tags:['No added sugar','Real fruit','Vegan','Halal']},
 {id:'lion',name:'Berry Lions Fruit Bites',ar:'قطع فواكه بالتوت على شكل أسد',cat:'fruit-bites',catName:'Fruit Bites',flavour:'Mixed berry',mascot:'Lion',img:'lion.jpg',color:'#d81f5f',price:9,was:11,rating:4.7,reviews:168,best:true,
  desc:'Little lion faces made from strawberry, raspberry and blueberry. A roaring good snack after school or on the way to practice.',
  ing:'Apple purée concentrate, strawberry purée (18%), raspberry purée (10%), blueberry purée (6%), pectin, black carrot concentrate.',allergen:'Made in a facility that also handles wheat and milk.',
  tags:['No added sugar','Real fruit','Vegan','Halal']},
 {id:'star',name:'Star Crunch Baked Crackers',ar:'مقرمشات مخبوزة على شكل نجوم',cat:'baked-crackers',catName:'Baked Crackers',flavour:'Lightly salted',mascot:'Star',img:'star.jpg',color:'#3fb8e0',price:8,was:null,rating:4.6,reviews:134,best:false,
  desc:'Golden star crackers, baked not fried, with whole wheat and a light pinch of salt. Great on their own or with hummus.',
  ing:'Whole wheat flour (55%), wheat flour, sunflower oil, oat flour, sea salt, raising agent.',allergen:'Contains wheat and oats (gluten).',
  tags:['Baked not fried','Whole grain','Halal']},
 {id:'animal',name:'Animal Crunch Baked Crackers',ar:'مقرمشات مخبوزة على شكل حيوانات',cat:'baked-crackers',catName:'Baked Crackers',flavour:'Honey wheat',mascot:'Giraffe & Elephant',img:'animal.jpg',color:'#9fd67a',price:8,was:null,rating:4.8,reviews:190,best:true,
  desc:'Elephants, lions and hippos in every pouch. Lightly sweetened with honey and baked until crunchy.',
  ing:'Whole wheat flour (50%), wheat flour, sunflower oil, honey (4%), oat flour, sea salt, raising agent.',allergen:'Contains wheat and oats (gluten). Not suitable for children under 12 months (honey).',
  tags:['Baked not fried','Whole grain','Halal']},
 {id:'letters',name:'Fruit Letter Rolls',ar:'لفائف الفواكه بالأحرف',cat:'fruit-rolls',catName:'Fruit Rolls',flavour:'Mango, berry & date',mascot:'ABC',img:'letters.jpg',color:'#b48be0',price:10,was:null,rating:4.5,reviews:96,best:false,
  desc:'Unroll, read, eat. Fruit leather rolls printed with letters, made from mango, strawberry and dates.',
  ing:'Date paste (40%), mango purée (30%), strawberry purée (20%), apple purée, lemon juice concentrate.',allergen:'Made in a facility that also handles wheat and milk.',
  tags:['No added sugar','Real fruit','Vegan','Halal']},
 {id:'lunchbox',name:'5-Day Lunchbox Multipack',ar:'عبوة وجبات المدرسة لمدة 5 أيام',cat:'multipacks',catName:'Multipacks',flavour:'Assorted',mascot:'Bear',img:'lunchbox.jpg',color:'#3fb8e0',price:39,was:45,rating:4.9,reviews:301,best:true,
  desc:'One snack pack for every school day, Monday to Friday. Includes Dino Mango, Berry Lions, Star Crunch, Animal Crunch and Fruit Letter Rolls.',
  ing:'See individual snacks. 5 × 25 g packs.',allergen:'Contains wheat and oats (gluten) in the cracker packs.',
  tags:['5 snacks','School-safe (nut free)','Halal']}
];
export const PACKS: Record<'def' | 'lunchbox', Pack[]> = {def:[{k:'1',l:'1 pouch',s:'40 g',m:1},{k:'6',l:'Box of 6',s:'6 × 40 g',m:5.5},{k:'12',l:'Box of 12',s:'12 × 40 g',m:10}],
             lunchbox:[{k:'1',l:'1 week',s:'5 packs',m:1},{k:'4',l:'4 weeks',s:'20 packs',m:3.6}]};
export const CATS = [{k:'fruit-bites',n:'Fruit Bites',c:'var(--berry)',img:'m-lion.jpg',sub:'Real fruit, fun shapes'},
            {k:'baked-crackers',n:'Baked Crackers',c:'var(--sky)',img:'m-star.jpg',sub:'Baked, never fried'},
            {k:'fruit-rolls',n:'Fruit Rolls',c:'var(--lilac)',img:'m-giraffe.jpg',sub:'Learn your ABCs'},
            {k:'multipacks',n:'Multipacks',c:'var(--leaf)',img:'m-bear.jpg',sub:'A week of lunchboxes'}];
export const CREW = [{n:'Dino',s:'Mango fan',img:'m-dino.jpg',c:'#ffd23f'},{n:'Leo',s:'Berry boss',img:'m-lion.jpg',c:'#d81f5f'},{n:'Twinkle',s:'Cracker star',img:'m-star.jpg',c:'#3fb8e0'},{n:'Gigi',s:'Tall snacker',img:'m-giraffe.jpg',c:'#9fd67a'},{n:'Ellie',s:'Never forgets lunch',img:'m-elephant.jpg',c:'#b48be0'},{n:'Bubu Bear',s:'Lunchbox captain',img:'m-bear.jpg',c:'#f5871f'}];

export const byId = (id: string) => P.find(p => p.id === id)
export const packsFor = (p: Product) => (p.id === 'lunchbox' ? PACKS.lunchbox : PACKS.def)
export const unit = (p: Product, k: string) =>
  packPrice(p.price, (packsFor(p).find(x => x.k === k) ?? packsFor(p)[0]).m)
