import { useEffect, useRef, useState } from "react";

// Giphy public beta key — fine for demos. Set VITE_GIPHY_KEY for your own.
const GIPHY_KEY = import.meta.env.VITE_GIPHY_KEY || "dc6zaTOxFJmzC";
const ENDPOINT = "https://api.giphy.com/v1/gifs";

export default function GifPicker({ onPick, onClose }) {
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Debounced search; empty query shows trending.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      const q = query.trim();
      const url = q
        ? `${ENDPOINT}/search?api_key=${GIPHY_KEY}&limit=24&rating=pg-13&q=${encodeURIComponent(q)}`
        : `${ENDPOINT}/trending?api_key=${GIPHY_KEY}&limit=24&rating=pg-13`;
      try {
        const res = await fetch(url);
        const json = await res.json();
        if (!cancelled) setGifs(json.data || []);
      } catch {
        if (!cancelled) setGifs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="gif-picker">
      <div className="gif-picker-head">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search GIFs"
        />
        <button className="link" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="gif-grid">
        {loading && gifs.length === 0 && <div className="gif-hint">Loading…</div>}
        {!loading && gifs.length === 0 && (
          <div className="gif-hint">No GIFs found.</div>
        )}
        {gifs.map((g) => {
          const full = g.images?.original?.url;
          const thumb = g.images?.fixed_width_small?.url || full;
          return (
            <button
              key={g.id}
              className="gif-cell"
              onClick={() => onPick(full)}
              title={g.title}
            >
              <img src={thumb} alt={g.title} loading="lazy" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
