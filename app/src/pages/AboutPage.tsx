import { Link } from 'react-router-dom'
import { IMGS } from '../data/products'

export default function AboutPage() {
  return (
    <>
      <div className="wrap page-title"><h1>Our story</h1></div>
      <div className="wrap about-hero">
        <div>
          <p style={{ fontSize: 19 }}>BUBU started in a Dubai kitchen with one question: why are kids' snacks either fun or good for them, but rarely both?</p>
          <p>So we shaped real fruit into dinosaurs and lions, baked crackers into stars and safari animals, and printed every pack in English and Arabic for families across the region.</p>
          <p>Today the BUBU crew of Dino, Leo, Twinkle, Gigi, Ellie and Bubu Bear rides along in lunchboxes all over the UAE.</p>
          <Link className="btn primary" to="/shop">Meet the snacks</Link>
          <p className="hint" style={{ marginTop: 14 }}>Placeholder story for the mock. Replace with the real brand story.</p>
        </div>
        <img src={IMGS['range.jpg']} alt="The full BUBU range" />
      </div>
    </>
  )
}
