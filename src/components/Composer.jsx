import { useState } from "react";
import Avatar from "./Avatar.jsx";
import GifPicker from "./GifPicker.jsx";

const MAX = 280;

export default function Composer({ onPost, myPubkey }) {
  const [text, setText] = useState("");
  const [showGif, setShowGif] = useState(false);

  function submit() {
    const content = text.trim();
    if (!content) return;
    onPost(content);
    setText("");
  }

  function onKeyDown(e) {
    // Cmd/Ctrl + Enter to post
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
  }

  function addGif(url) {
    if (!url) return;
    setText((t) => (t ? `${t.trimEnd()}\n${url}` : url));
    setShowGif(false);
  }

  const remaining = MAX - text.length;

  return (
    <div className="composer">
      <Avatar pubkey={myPubkey} />
      <div className="composer-main">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          onKeyDown={onKeyDown}
          placeholder="What's happening?"
          rows={2}
        />
        {showGif && (
          <GifPicker onPick={addGif} onClose={() => setShowGif(false)} />
        )}
        <div className="composer-actions">
          <button
            type="button"
            className="gif-btn"
            onClick={() => setShowGif((s) => !s)}
          >
            GIF
          </button>
          <span className={`count ${remaining <= 20 ? "low" : ""}`}>
            {remaining}
          </span>
          <button onClick={submit} disabled={!text.trim()}>
            Post
          </button>
        </div>
      </div>
    </div>
  );
}
