import { useState } from "react";
import { createIdentity, loginWithNsec } from "../nostr.js";

export default function Login({ onLogin }) {
  const [nsec, setNsec] = useState("");
  const [error, setError] = useState("");

  function handleLogin() {
    setError("");
    try {
      onLogin(loginWithNsec(nsec));
    } catch (e) {
      setError(e.message);
    }
  }

  function handleCreate() {
    const id = createIdentity();
    alert(
      "New account created!\n\nYour private key (nsec) — save it somewhere safe, " +
        "it's the only way back into this account:\n\n" +
        id.nsec
    );
    onLogin(id);
  }

  return (
    <div className="login">
      <div className="login-brand">revert</div>
      <h1>Sign in to your account</h1>
      <p className="login-sub">See and post your own notes.</p>

      <input
        type="password"
        value={nsec}
        onChange={(e) => setNsec(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleLogin()}
        placeholder="Paste your nsec1… key"
        autoFocus
      />
      <button className="primary" onClick={handleLogin} disabled={!nsec.trim()}>
        Log in
      </button>

      {error && <div className="login-error">{error}</div>}

      <div className="login-divider">or</div>

      <button className="ghost" onClick={handleCreate}>
        Create a new account
      </button>

      <p className="login-note">
        Your key is stored only in this browser and never sent to any relay.
      </p>
    </div>
  );
}
