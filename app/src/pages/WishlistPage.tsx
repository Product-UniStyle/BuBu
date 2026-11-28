import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useProducts } from '../context/ProductsContext'
import { useWishlist } from '../context/WishlistContext'
import { IMGS } from '../data/products'

export default function WishlistPage() {
  const { wish } = useWishlist()
  const { user } = useAuth()
  const { products } = useProducts()
  const list = wish.map(slug => products.find(p => p.slug === slug)).filter(p => p !== undefined)

  return (
    <>
      <div className="wrap page-title">
        <h1>Wishlist</h1>
        <p className="hint">{list.length} saved snack{list.length === 1 ? '' : 's'}{!user && ' · saved on this device. Sign in to keep them.'}</p>
      </div>
      <div className="wrap" style={{ paddingBottom: 60 }}>
        {list.length ? (
          <div className="grid">{list.map(p => <ProductCard key={p.slug} product={p} />)}</div>
        ) : (
          <div className="empty">
            <img src={IMGS['m-giraffe.jpg']} alt="" />
            <h3>Nothing saved yet</h3>
            <p className="hint">Tap the heart on any snack to save it here.</p>
            <Link className="btn primary" to="/shop">Browse snacks</Link>
          </div>
        )}
      </div>
    </>
  )
}
