import { useEffect, useRef, useState } from "react";
import {
  loadIdentity,
  logout,
  connectPool,
  publishNote,
  shortNpub,
  RELAYS,
  ROOM_TAG,
} from "./nostr.js";
import Login from "./components/Login.jsx";
import Composer from "./components/Composer.jsx";
import Feed from "./components/Feed.jsx";

const MAX_NOTES = 100;

export default function App() {
  const [identity, setIdentity] = useState(() => loadIdentity());
  const [view, setView] = useState("room"); // "room" = everyone here, "mine" = just me
  const [notes, setNotes] = useState([]);
  const [connected, setConnected] = useState(0);
  const poolRef = useRef(null);
  const seenIds = useRef(new Set());

  // Connect (and re-connect) whenever the identity or selected view changes.
  useEffect(() => {
    if (!identity) return;

    // Fresh feed for this subscription.
    seenIds.current = new Set();
    setNotes([]);
    setConnected(0);

    const filter =
      view === "mine"
        ? { kinds: [1], authors: [identity.pk], limit: 50 }
        : { kinds: [1], "#t": [ROOM_TAG], limit: 50 };

    const pool = connectPool({
      filter,
      onStatus: (n) => setConnected(n),
      onNote: (event) => {
        if (seenIds.current.has(event.id)) return;
        seenIds.current.add(event.id);
        setNotes((prev) =>
          [event, ...prev]
            .sort((a, b) => b.created_at - a.created_at)
            .slice(0, MAX_NOTES)
        );
      },
    });
    poolRef.current = pool;
    return () => pool.close();
  }, [identity, view]);

  if (!identity) {
    return <Login onLogin={setIdentity} />;
  }

  function handlePost(content) {
    const pool = poolRef.current;
    if (!pool || !pool.anyOpen()) {
      alert("Not connected to any relay yet — try again in a moment.");
      return;
    }
    const event = publishNote(pool, identity.sk, content);
    // Optimistically show our own note immediately.
    if (!seenIds.current.has(event.id)) {
      seenIds.current.add(event.id);
      setNotes((prev) => [event, ...prev]);
    }
  }

  function handleLogout() {
    if (!confirm("Log out? Make sure you've saved your nsec to log back in."))
      return;
    logout();
    poolRef.current?.close();
    setIdentity(null);
  }

  function copyNsec() {
    navigator.clipboard.writeText(identity.nsec);
    alert("Private key (nsec) copied to clipboard.\nKeep it secret!");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <h1>Home</h1>
          <span
            className={`status ${connected > 0 ? "online" : "offline"}`}
            title={`${connected}/${RELAYS.length} relays connected`}
          >
            <span className="dot" />
            {connected > 0 ? "Connected" : "Connecting"} · {connected}/
            {RELAYS.length}
          </span>
        </div>
        <div className="account">
          <code title={identity.npub}>{shortNpub(identity.pk)}</code>
          <button
            className="link"
            onClick={copyNsec}
            title="Reveal and copy your private key"
          >
            Copy key
          </button>
          <button className="link" onClick={handleLogout} title="Log out">
            Log out
          </button>
        </div>
      </header>

      <nav className="tabs">
        <button
          className={view === "room" ? "tab active" : "tab"}
          onClick={() => setView("room")}
        >
          Room
        </button>
        <button
          className={view === "mine" ? "tab active" : "tab"}
          onClick={() => setView("mine")}
        >
          My notes
        </button>
      </nav>

      <Composer onPost={handlePost} myPubkey={identity.pk} />
      <Feed notes={notes} myPubkey={identity.pk} view={view} />
    </div>
  );
}
