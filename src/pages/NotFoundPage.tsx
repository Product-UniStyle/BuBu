import { Link } from 'react-router-dom'
import { IMGS } from '../data/products'

export default function NotFoundPage() {
  return (
    <div className="wrap done">
      <img src={IMGS['m-elephant.jpg']} alt="Ellie the elephant" />
      <h1>Ellie can't find that page</h1>
      <p>The link may be old or mistyped.</p>
      <Link className="btn primary" to="/">Back home</Link>
    </div>
  )
}
