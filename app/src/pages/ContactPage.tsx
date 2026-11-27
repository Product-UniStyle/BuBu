import type { FormEvent } from 'react'
import { useToast } from '../components/Toast'

export default function ContactPage() {
  const toast = useToast()
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.currentTarget.reset()
    toast('Message sent (mock). We reply within 1 working day.')
  }

  return (
    <>
      <div className="wrap page-title"><h1>Contact us</h1></div>
      <div className="wrap contact">
        <div className="cards">
          <div className="panel"><h3>Customer care</h3><p className="hint">Sunday to Thursday, 9 AM to 6 PM</p><p>hello@bubusnacks.ae<br />+971 4 000 0000</p></div>
          <div className="panel"><h3>Schools &amp; wholesale</h3><p>trade@bubusnacks.ae</p></div>
          <p className="hint">Placeholder contact details.</p>
        </div>
        <form className="panel" onSubmit={send}>
          <h3>Send us a message</h3>
          <div className="form">
            <div className="field"><label htmlFor="c-name">Name</label><input id="c-name" required /></div>
            <div className="field"><label htmlFor="c-email">Email</label><input id="c-email" type="email" required /></div>
            <div className="field full">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic"><option>My order</option><option>Product question</option><option>Schools &amp; wholesale</option><option>Something else</option></select>
            </div>
            <div className="field full"><label htmlFor="c-msg">Message</label><textarea id="c-msg" rows={5} required /></div>
            <div className="full"><button className="btn green">Send message</button></div>
          </div>
        </form>
      </div>
    </>
  )
}
