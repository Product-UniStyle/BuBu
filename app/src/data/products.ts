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

// Home page category boxes use the colour and picture set on the admin Categories
// screen. Until one is set, a box takes these, so every box still looks finished.
const TILE_COLORS = ['var(--berry)', 'var(--sky)', 'var(--lilac)', 'var(--leaf)', 'var(--smile)', '#2f9e8f']
const MASCOTS = ['m-lion.jpg', 'm-star.jpg', 'm-giraffe.jpg', 'm-bear.jpg', 'm-dino.jpg', 'm-elephant.jpg']
const STARTER_IMAGES: Record<string, string> = {
  'fruit-bites': 'm-lion.jpg', 'baked-crackers': 'm-star.jpg', 'fruit-rolls': 'm-giraffe.jpg', multipacks: 'm-bear.jpg',
}

export const tileColor = (color: string, index: number) => color || TILE_COLORS[index % TILE_COLORS.length]
export const tileImage = (image: string, key: string, index: number) =>
  image || IMGS[STARTER_IMAGES[key] ?? MASCOTS[index % MASCOTS.length]]

export const CREW = [
  { n: 'Dino', s: 'Mango fan', img: 'm-dino.jpg', c: '#ffd23f' },
  { n: 'Leo', s: 'Berry boss', img: 'm-lion.jpg', c: '#d81f5f' },
  { n: 'Twinkle', s: 'Cracker star', img: 'm-star.jpg', c: '#3fb8e0' },
  { n: 'Gigi', s: 'Tall snacker', img: 'm-giraffe.jpg', c: '#9fd67a' },
  { n: 'Ellie', s: 'Never forgets lunch', img: 'm-elephant.jpg', c: '#b48be0' },
  { n: 'Bubu Bear', s: 'Lunchbox captain', img: 'm-bear.jpg', c: '#f5871f' },
]
