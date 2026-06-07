// All Nostr crypto + relay logic lives here.
import {
  generateSecretKey,
  getPublicKey,
  finalizeEvent,
  nip19,
} from "nostr-tools";

// Notes are read from and published to all of these relays in parallel.
export const RELAYS = [
  "wss://relay.damus.io",
  "wss://nos.lol",
  "wss://relay.primal.net",
  "wss://relay.nostr.band",
];

const SK_STORAGE_KEY = "nostr_sk"; // hex-encoded private key

// Notes posted by this app carry this hashtag tag so we can show a shared
// "room" of everyone using the site, without pulling the global firehose.
export const ROOM_TAG = "spotonchat";

// ---- Identity ---------------------------------------------------------------

// Build the identity object from a raw secret key (Uint8Array).
// The private key NEVER leaves the browser; only its derived public key and
// signatures are published.
function identityFromSk(sk) {
  const pk = getPublicKey(sk);
  return {
    sk, // Uint8Array, kept in memory only
    pk, // hex public key
    npub: nip19.npubEncode(pk),
    nsec: nip19.nsecEncode(sk),
  };
}

// Return the saved identity, or null if nobody is logged in yet.
export function loadIdentity() {
  const hex = localStorage.getItem(SK_STORAGE_KEY);
  if (!hex) return null;
  try {
    return identityFromSk(hexToBytes(hex));
  } catch {
    return null;
  }
}

// Create a brand-new account (fresh keypair) and persist it.
export function createIdentity() {
  const sk = generateSecretKey();
  localStorage.setItem(SK_STORAGE_KEY, bytesToHex(sk));
  return identityFromSk(sk);
}

// Log in with an existing nsec (or raw hex private key). Throws if invalid.
export function loginWithNsec(input) {
  const trimmed = input.trim();
  let sk;
  if (trimmed.startsWith("nsec1")) {
    const { type, data } = nip19.decode(trimmed);
    if (type !== "nsec") throw new Error("Not an nsec key");
    sk = data; // Uint8Array
  } else if (/^[0-9a-f]{64}$/i.test(trimmed)) {
    sk = hexToBytes(trimmed);
  } else {
    throw new Error("Enter a valid nsec1… key (or 64-char hex).");
  }
  localStorage.setItem(SK_STORAGE_KEY, bytesToHex(sk));
  return identityFromSk(sk);
}

// Log out: forget the key so the login screen shows again.
export function logout() {
  localStorage.removeItem(SK_STORAGE_KEY);
}

// ---- Publishing -------------------------------------------------------------

// Sign a kind:1 text note locally and broadcast it to every connected relay.
// Every note is tagged with the room hashtag so it shows up in the shared room.
export function publishNote(pool, sk, content) {
  const event = finalizeEvent(
    {
      kind: 1,
      created_at: Math.floor(Date.now() / 1000),
      tags: [["t", ROOM_TAG]],
      content,
    },
    sk
  );
  pool.publish(event);
  return event;
}

// ---- Relay pool -------------------------------------------------------------

// Open a websocket to every relay, subscribe to recent notes on each, and
// stream de-duplication is left to the caller (events arrive from many relays).
// Returns a pool with publish() and close(). onStatus reports how many relays
// are currently connected.
export function connectPool({ filter, onNote, onStatus }) {
  const subId = "feed-" + Math.random().toString(36).slice(2, 8);
  const sockets = [];
  let connectedCount = 0;

  const report = () => onStatus?.(connectedCount, RELAYS.length);

  for (const url of RELAYS) {
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      continue;
    }

    ws.onopen = () => {
      connectedCount++;
      report();
      ws.send(JSON.stringify(["REQ", subId, filter]));
    };

    ws.onmessage = (msg) => {
      let data;
      try {
        data = JSON.parse(msg.data);
      } catch {
        return;
      }
      if (data[0] === "EVENT" && data[1] === subId) {
        onNote?.(data[2]);
      }
    };

    ws.onclose = () => {
      connectedCount = Math.max(0, connectedCount - 1);
      report();
    };
    ws.onerror = () => {};

    sockets.push(ws);
  }

  return {
    publish(event) {
      const payload = JSON.stringify(["EVENT", event]);
      for (const ws of sockets) {
        if (ws.readyState === WebSocket.OPEN) ws.send(payload);
      }
    },
    anyOpen() {
      return sockets.some((ws) => ws.readyState === WebSocket.OPEN);
    },
    close() {
      for (const ws of sockets) {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      }
    },
  };
}

// ---- helpers ----------------------------------------------------------------

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function shortNpub(pubkeyHex) {
  const npub = nip19.npubEncode(pubkeyHex);
  return npub.slice(0, 10) + "…" + npub.slice(-4);
}

// A short handle like "abcd…wxyz" (without the npub prefix), for @mentions.
export function handle(pubkeyHex) {
  const npub = nip19.npubEncode(pubkeyHex).slice(5); // drop "npub1"
  return npub.slice(0, 6) + "…" + npub.slice(-4);
}

// Deterministic gradient avatar derived from the pubkey, so each account has a
// stable, recognizable colour (no external avatar service needed).
export function avatarGradient(pubkeyHex) {
  let h1 = 0;
  let h2 = 0;
  for (let i = 0; i < pubkeyHex.length; i++) {
    const c = pubkeyHex.charCodeAt(i);
    if (i % 2) h1 = (h1 + c) % 360;
    else h2 = (h2 + c * 3) % 360;
  }
  return `linear-gradient(135deg, hsl(${h1} 70% 55%), hsl(${(h2 + 60) % 360} 70% 45%))`;
}

// First two characters of the npub body, used as avatar initials.
export function avatarInitials(pubkeyHex) {
  return nip19.npubEncode(pubkeyHex).slice(5, 7).toUpperCase();
}

export function timeAgo(unixSeconds) {
  const s = Math.floor(Date.now() / 1000 - unixSeconds);
  if (s < 60) return s + "s";
  if (s < 3600) return Math.floor(s / 60) + "m";
  if (s < 86400) return Math.floor(s / 3600) + "h";
  return Math.floor(s / 86400) + "d";
}
