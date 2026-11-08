import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Padlock } from "@lucasmarkes/hairline/react";

const cfg = {
  login: { t: "Welcome back", b: "Log in", f: [["Email", "email"], ["Password", "password"]], go: "/explore" },
  register: { t: "Create your account", b: "Sign up", f: [["Full name", "text"], ["University", "text"], ["Email", "email"], ["Password", "password"]], go: "/explore" },
  forgot: { t: "Reset password", b: "Send link", f: [["Email", "email"]], go: "" },
};

export default function Auth({ mode }) {
  const c = cfg[mode];
  const nav = useNavigate();
  const [msg, setMsg] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (c.go) nav(c.go);
    else setMsg("Reset link sent. Check your email.");
  };
  return (
    <div className="w">
      <form className="cd fm" onSubmit={submit}>
        <div className="hl-fig on-card fig140"><Padlock label="Padlock" /></div>
        <h2>{c.t}</h2>
        <div className="gd"></div>
        {c.f.map(([l, t]) => <label key={l}>{l}<input type={t} required /></label>)}
        {msg !== "" && <p className="msg">{msg}</p>}
        <button className="b blk">{c.b}</button>
        <p className="mu ctr">
          {mode === "login" && <><Link to="/forgot">Forgot password?</Link> · <Link to="/register">Sign up</Link></>}
          {mode !== "login" && <Link to="/login">Back to login</Link>}
        </p>
      </form>
    </div>
  );
}
