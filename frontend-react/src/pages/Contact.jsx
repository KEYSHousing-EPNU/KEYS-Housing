import { useState } from "react";
import { Router as WifiRouter } from "@lucasmarkes/hairline/react";

export default function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="w">
      <div className="two">
        <form className="cd" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <h2>Contact us</h2>
          <div className="gd"></div>
          <label>Name<input required /></label>
          <label>Email<input type="email" required /></label>
          <label>Message<textarea rows="4" required></textarea></label>
          {sent && <p className="msg">Message sent. We will reply soon.</p>}
          <button className="b">Send</button>
        </form>
        <div className="hl-fig"><WifiRouter label="Router" /></div>
      </div>
    </div>
  );
}
