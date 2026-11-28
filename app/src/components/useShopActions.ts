import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { useWishlist } from '../context/WishlistContext'
import { useToast } from './Toast'

// Cart and wishlist actions with their toast messages.
export function useShopActions() {
  const { addToCart } = useCart()
  const { wish, toggleWish } = useWishlist()
  const { productName } = useLanguage()
  const { products } = useProducts()
  const toast = useToast()

  return {
    wish,
    add(slug: string, packKey = '1', qty = 1) {
      const product = products.find(p => p.slug === slug)
      addToCart(slug, packKey, qty)
      toast((product ? productName(product) : 'Snack') + ' added to your bag')
    },
    save(slug: string) {
      toggleWish(slug)
      toast(wish.includes(slug) ? 'Removed from wishlist' : 'Saved to wishlist')
    },
  }
}
