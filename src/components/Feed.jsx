import Note from "./Note.jsx";

export default function Feed({ notes, myPubkey, view }) {
  if (notes.length === 0) {
    return (
      <div className="empty">
        {view === "mine"
          ? "You haven't posted anything yet. Your notes will show up here."
          : "No messages in the room yet. Say something to get it started."}
      </div>
    );
  }
  return (
    <div className="feed">
      {notes.map((event) => (
        <Note key={event.id} event={event} mine={event.pubkey === myPubkey} />
      ))}
    </div>
  );
}
