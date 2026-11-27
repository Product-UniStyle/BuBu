const PAGES = {
  shipping: ['Shipping & delivery', [['Where we deliver', 'All seven emirates of the UAE. GCC delivery is planned.'], ['Delivery times', 'Same day in Dubai for orders placed before 2 PM. Next working day elsewhere in the UAE.'], ['Delivery fees', 'Free on orders over AED 75. AED 15 below that. Cash on delivery may add AED 5.'], ['Tracking', 'You get an SMS and email with a tracking link once your order leaves our warehouse.']]],
  returns: ['Returns & refunds', [['Unopened items', 'Return unopened snacks within 14 days for a full refund.'], ['Damaged or wrong items', 'Send us a photo within 48 hours and we will replace them free.'], ['Refund timing', 'Card refunds take 5 to 10 working days to appear.']]],
  privacy: ['Privacy policy', [['What we collect', 'Your name, contact details, delivery address and order history.'], ['How we use it', 'To deliver orders, provide support and, if you opt in, send BUBU Club emails.'], ['Your choices', 'You can unsubscribe or ask us to delete your data at any time.']]],
  terms: ['Terms & conditions', [['Orders', 'Orders are confirmed once payment is received or cash on delivery is accepted.'], ['Prices', 'All prices are in AED and include 5% VAT.'], ['Product information', 'We check nutrition and allergen details carefully. Always read the pack before eating.']]],
} as const

export default function LegalPage({ page }: { page: keyof typeof PAGES }) {
  const [title, sections] = PAGES[page]
  return (
    <>
      <div className="wrap page-title"><h1>{title}</h1></div>
      <div className="wrap prose">
        <div className="ph">Placeholder text for the mock design. Replace with reviewed legal copy before launch.</div>
        {sections.map(([heading, text]) => (
          <section key={heading}><h2>{heading}</h2><p>{text}</p></section>
        ))}
      </div>
    </>
  )
}
