
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Padlock } from "@lucasmarkes/hairline/react";
import { apiFetch } from "../api";
import { useAuth } from "../auth";

const cfg = {
  login: {
    t: "Welcome back",
    b: "Log in",
  },
  register: {
    t: "Create your account",
    b: "Sign up",
  },
  forgot: {
    t: "Reset password",
    b: "Send link",
  },
};

export default function Auth({ mode }) {
  const c = cfg[mode];
  const nav = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role: "Student",
  });

  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const submit = async (e) => {
    e.preventDefault();

    setMsg("");
    setError("");

    if (mode === "forgot") {
      setError("Password reset is not available yet.");
      return;
    }

    const endpoint =
      mode === "login"
        ? "/api/auth/login"
        : "/api/auth/register";

    const payload =
      mode === "login"
        ? {
            email: form.email,
            password: form.password,
          }
        : {
            full_name: form.full_name,
            email: form.email,
            phone: form.phone || null,
            password: form.password,
            role: form.role,
          };

    try {
      setLoading(true);

      const data = await apiFetch(endpoint, {
        method: "POST",
        body: payload,
      });

      signIn(data);

      // Return to the page that asked for login (e.g. Contact owner),
      // otherwise go to Explore.
      const from = location.state?.from;
      const role = data.user?.role;

      // Each kind of account lands on its own page.
      const home =
        role === "Admin" ? "/admin" : role === "Owner" ? "/owner" : "/explore";

      // Only go back to the page that asked for login if this role may use it.
      const back =
        from?.pathname &&
        !(role === "Admin" && from.pathname !== "/admin") &&
        !(role === "Owner" && from.pathname === "/contact")
          ? from
          : null;

      nav(back?.pathname || home, {
        replace: true,
        state: back?.state,
      });
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w">
      <form className="cd fm" onSubmit={submit}>
        <div className="hl-fig on-card fig140">
          <Padlock label="Padlock" />
        </div>

        <h2>{c.t}</h2>

        <div className="gd"></div>

        {mode === "register" && (
          <>
            <label>
              Full name
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                minLength={3}
                maxLength={200}
                required
              />
            </label>

            <label>
              Phone (Optional)
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
              />
            </label>

            <label>
              Account type
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                required
              >
                <option value="Student">Student</option>
                <option value="Owner">Property Owner</option>
              </select>
            </label>
          </>
        )}

        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </label>

        {(mode === "login" || mode === "register") && (
          <label>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={mode === "register" ? 8 : undefined}
              maxLength={72}
              autoComplete={
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
              required
            />
          </label>
        )}

        {msg && <p className="msg">{msg}</p>}

        {error && (
          <p className="msg" role="alert">
            {error}
          </p>
        )}

        <button
          className="b blk"
          type="submit"
          disabled={loading}
        >
          {loading ? "Please wait..." : c.b}
        </button>

        <p className="mu ctr">
          {mode === "login" && (
            <>
              <Link to="/forgot">Forgot password?</Link>
              {" · "}
              <Link to="/register" state={location.state}>
                Sign up
              </Link>
            </>
          )}

          {mode !== "login" && (
            <Link to="/login" state={location.state}>
              Back to login
            </Link>
          )}
        </p>
      </form>
    </div>
  );
}
