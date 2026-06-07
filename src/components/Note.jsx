import Avatar from "./Avatar.jsx";
import { shortNpub, handle, timeAgo } from "../nostr.js";

const URL_RE = /(https?:\/\/[^\s]+)/g;
const IMG_RE = /\.(gif|png|jpe?g|webp|avif)(\?[^\s]*)?$/i;

function isImageUrl(url) {
  return IMG_RE.test(url) || /(?:media\.giphy\.com|media[0-9]*\.tenor\.com)/i.test(url);
}

// Split note content into text, links, and inline images.
function renderContent(content) {
  const parts = content.split(URL_RE);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part; // plain text between URLs
    if (isImageUrl(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noreferrer noopener">
          <img className="note-media" src={part} alt="" loading="lazy" />
        </a>
      );
    }
    return (
      <a key={i} href={part} target="_blank" rel="noreferrer noopener">
        {part}
      </a>
    );
  });
}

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
        <div className="note-body">{renderContent(event.content)}</div>
      </div>
    </article>
  );
}
