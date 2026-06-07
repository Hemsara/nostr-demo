import { avatarGradient, avatarInitials } from "../nostr.js";

export default function Avatar({ pubkey, size = 44 }) {
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        background: avatarGradient(pubkey),
        fontSize: size * 0.36,
      }}
    >
      {avatarInitials(pubkey)}
    </div>
  );
}
