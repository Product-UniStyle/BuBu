import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { useWishlist } from '../context/WishlistContext'
import { byId } from '../data/products'
import { useToast } from './Toast'

// Cart and wishlist actions with their toast messages.
export function useShopActions() {
  const { addToCart } = useCart()
  const { wish, toggleWish } = useWishlist()
  const { productName } = useLanguage()
  const toast = useToast()

  return {
    wish,
    add(id: string, pack = '1', q = 1) {
      addToCart(id, pack, q)
      toast(productName(byId(id)!) + ' added to your bag')
    },
    save(id: string) {
      toggleWish(id)
      toast(wish.includes(id) ? 'Removed from wishlist' : 'Saved to wishlist')
    },
  }
}
