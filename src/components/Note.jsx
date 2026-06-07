import Avatar from "./Avatar.jsx";
import { shortNpub, handle, timeAgo } from "../nostr.js";

export default function Note({ event, mine }) {
  return (
    <article className="note">
      <Avatar pubkey={event.pubkey} />
      <div className="note-main">
        <div className="note-head">
          <span className="name">{shortNpub(event.pubkey)}</span>
          {mine && <span className="badge">You</span>}
          <span className="handle">@{handle(event.pubkey)}</span>
          <span className="sep">·</span>
          <span className="time">{timeAgo(event.created_at)}</span>
        </div>
        <div className="note-body">{event.content}</div>
      </div>
    </article>
  );
}
