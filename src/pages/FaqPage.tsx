import { Link } from 'react-router-dom'

const q=[['Are BUBU snacks nut free?','Yes. All BUBU snacks are made without peanuts or tree nuts, so they are suitable for nut-free schools.'],['Do the fruit bites have added sugar?','No. Our fruit bites and letter rolls are sweetened only by the fruit they are made from.'],['From what age can my child eat BUBU?','Fruit bites and letter rolls are suitable from 12 months. Crackers are recommended from 3 years.'],['Are your products halal?','Yes, all BUBU products are halal certified.'],['Where do you deliver?','Across all seven emirates. GCC delivery is coming soon.'],['How long does delivery take?','Same day in Dubai for orders before 2 PM, next day elsewhere in the UAE.'],['Is delivery free?','Delivery is free on orders over AED 75. Below that it is AED 15.'],['Can I return snacks?','Unopened items can be returned within 14 days. Damaged or wrong items are replaced free.'],['Do you supply schools and nurseries?','Yes. Contact us for bulk pricing and school snack programmes.'],['Where can I buy BUBU in stores?','A store finder is coming soon. For now, order online here.']];

function FaqPage() {
  return (
    <>
      <div className="wrap page-title">
        <h1>Frequently asked questions</h1>
        <p className="hint">Can't find it? <Link className="link" to="/contact">Contact us</Link>.</p>
      </div>
      <div className="wrap">
        <div className="faq">
          {q.map((x, i) => (
            <details key={x[0]} open={i === 0}>
              <summary>{x[0]}</summary>
              <p>{x[1]}</p>
            </details>
          ))}
        </div>
      </div>
    </>
  )
}

export default FaqPage
