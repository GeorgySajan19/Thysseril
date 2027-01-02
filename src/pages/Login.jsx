import { JESUS_IMAGE_URL } from "../constants";

export default function Login({
  authMode,
  setAuthMode,
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  error,
  busy,
  onEmailAuth,
  onGoogleSignIn,
}) {
  return (
    <main className="login-page">
      <form className="login-card" onSubmit={onEmailAuth}>
        <img
          src={JESUS_IMAGE_URL}
          alt="Jesus"
          style={{
            width: "120px",
            height: "120px",
            objectFit: "cover",
            borderRadius: "50%",
            margin: "0 auto 12px",
            display: "block",
            border: "3px solid #e2e8f0",
            boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
          }}
        />
        <p className="eyebrow">OUR FAMILY · OUR ROOTS</p>
        <h1>Thysseril Family</h1>
        <p>
          {authMode === "signin"
            ? "Sign in to access the family portal."
            : "Create your account to join the family portal."}
        </p>

        <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
          <button
            type="button"
            className={authMode === "signin" ? "primary" : "secondary"}
            style={{ flex: 1 }}
            onClick={() => {
              setAuthMode("signin");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={authMode === "signup" ? "primary" : "secondary"}
            style={{ flex: 1 }}
            onClick={() => {
              setAuthMode("signup");
            }}
          >
            Sign Up
          </button>
        </div>

        {authMode === "signup" && (
          <label>
            Full name
            <input
              type="text"
              required
              placeholder="Enter your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>
        )}

        <label>
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="primary" disabled={busy}>
          {busy
            ? "Please wait..."
            : authMode === "signin"
            ? "Sign in"
            : "Create account"}
        </button>

        <div
          style={{
            textAlign: "center",
            margin: "12px 0",
            fontSize: "0.85rem",
            color: "#64748b",
          }}
        >
          — or —
        </div>

        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={onGoogleSignIn}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          Continue with Google
        </button>
      </form>
    </main>
  );
}