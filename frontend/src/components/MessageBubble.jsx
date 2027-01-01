
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";

const REACTION_EMOJIS = [
  "❤️", "😂", "👍", "😮", "😢", "🔥",
  "😍", "🥰", "😊", "🎉", "🙏", "👏",
  "🫵", "🤝🏻", "✌️", "🫰", "✋", "☝️",
  "👇", "👎", "🖕", "☠️", "🤪", "😛",
  "😇", "😀", "🥹", "😅", "🤣", "👻",
  "💩", "👺", "👹", "👿", "🤠", "🤑",
  "🤕", "🤒", "😷", "🤧", "🤮", "🤢",
  "🥴", "🤐", "😵", "😴", "🫪", "🥱",
  "😲", "😧", "😬", "🫨", "🤥", "🤫",
  "😱", "😰", "😥", "🤗", "😭", "🥸",
  "🤓", "😎", "🧐", "😕", "😟", "🙁",
  "☹️", "😮‍💨", "😯", "😳", "🥺", "😦",
  "🥵", "🥶", "😵‍💫", "🤯", "🥳", "🚫",
  "💯", "❓", "❗", "❌", "💔", "❤️‍🔥",
  "💓", "💞", "💘", "👑"
];

export default function MessageBubble({ message, onReply }) {
  const { user } = useAuth();

  const {
    editMessage,
    deleteMessage,
    reactMessage,
    pinMessage
  } = useChat();

  const [showEmoji, setShowEmoji] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  // Close full image preview with Escape key
  useEffect(() => {
    if (!showFullImage) return;

    const handleEscape = e => {
      if (e.key === "Escape") {
        setShowFullImage(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showFullImage]);

  const mine =
    String(message.sender?._id) === String(user?._id);

  const seenBySomeoneElse = (message.readBy || []).some(
    reader =>
      String(reader?._id || reader) !== String(user?._id)
  );

  const canEdit =
    mine &&
    !seenBySomeoneElse &&
    !message.imageData;

  // Edit Message
  const edit = async () => {
    if (!canEdit) return;

    const next = prompt("Edit message", message.content);

    if (next?.trim() && next !== message.content) {
      try {
        await editMessage(message._id, next);
      } catch (e) {
        alert(e.response?.data?.message || "Edit failed");
      }
    }
  };

  // Delete Message
  const remove = async () => {
    if (!confirm("Delete this message?")) return;

    try {
      await deleteMessage(message._id);
    } catch (e) {
      alert(e.response?.data?.message || "Delete failed");
    }
  };

  // React to Message
  const react = async emoji => {
    try {
      await reactMessage(message._id, emoji);
      setShowEmoji(false);
    } catch (e) {
      alert(e.response?.data?.message || "Reaction failed");
    }
  };

  // Pin Message
  const pin = async () => {
    try {
      await pinMessage(message._id);
    } catch (e) {
      alert(e.response?.data?.message || "Pin failed");
    }
  };

  return (
    <div className={`message-row ${mine ? "mine" : ""}`}>

      <div className={`bubble ${mine ? "sent" : "received"}`}>

        {/* Sender Name */}
        {!mine && (
          <small className="sender-name">
            {message.sender?.name}
          </small>
        )}

        {/* Reply Preview */}
        {message.replyTo && (
          <div className="reply-preview">
            ↪ {message.replyTo.sender?.name}:{" "}
            {message.replyTo.content}
          </div>
        )}

        {/* Message Content */}
        <div>{message.content}</div>

        {/* Shared Image Thumbnail */}
        {message.imageData && (
          <img
            className="shared-image"
            src={message.imageData}
            alt="Shared image"
            loading="lazy"
            onClick={() => setShowFullImage(true)}
            title="Click to view full image"
          />
        )}

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className="reactions">
            {message.reactions.map((reaction, i) => (
              <button
                type="button"
                className="reaction-chip"
                key={`${reaction.user?._id || i}-${reaction.emoji}`}
                title={`${reaction.user?.name || "User"} reacted ${reaction.emoji}`}
                onClick={() => react(reaction.emoji)}
              >
                {reaction.emoji}
              </button>
            ))}
          </div>
        )}

        {/* Message Time and Status */}
        <div className="message-meta">

          {message.edited ? "edited · " : ""}
          {message.pinned ? "📌 · " : ""}

          {new Date(message.createdAt).toLocaleTimeString(
            [],
            {
              hour: "2-digit",
              minute: "2-digit"
            }
          )}

          {mine && (
            <span className="read-mark">
              {seenBySomeoneElse
                ? " ✓✓ Seen"
                : " ✓ Sent"}
            </span>
          )}

        </div>

        {/* Message Actions */}
        <div className="message-actions">

          {/* Reply */}
          <button
            type="button"
            onClick={() => onReply?.(message)}
          >
            ↩ Reply
          </button>

          {/* Emoji Reaction */}
          <div className="message-emoji-wrapper">

            <button
              type="button"
              className="message-emoji-toggle"
              onClick={() => setShowEmoji(prev => !prev)}
              title="React to message"
              aria-label="React to message"
              aria-expanded={showEmoji}
            >
              😀
            </button>

            {showEmoji && (
              <div className="message-emoji-picker">
                {REACTION_EMOJIS.map((emoji, index) => (
                  <button
                    type="button"
                    key={`${emoji}-${index}`}
                    onClick={() => react(emoji)}
                    title={`React ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* Pin */}
          <button
            type="button"
            onClick={pin}
          >
            {message.pinned ? "Unpin" : "Pin"}
          </button>

          {/* Edit and Delete */}
          {mine && (
            <>
              <button
                type="button"
                onClick={edit}
                disabled={!canEdit}
                title={
                  seenBySomeoneElse
                    ? "Cannot edit after seen"
                    : "Edit message"
                }
              >
                {seenBySomeoneElse
                  ? "Seen · Locked"
                  : "Edit"}
              </button>

              <button
                type="button"
                onClick={remove}
              >
                Delete
              </button>
            </>
          )}

        </div>

      </div>

      {/* Full Screen Image Preview */}
      {showFullImage && message.imageData && (
        <div
          className="image-lightbox"
          onClick={() => setShowFullImage(false)}
        >

          {/* Close Button */}
          <button
            type="button"
            className="image-lightbox-close"
            onClick={() => setShowFullImage(false)}
            aria-label="Close image preview"
          >
            ×
          </button>

          {/* Full Size Image */}
          <img
            className="image-lightbox-content"
            src={message.imageData}
            alt="Full size shared image"
            onClick={e => e.stopPropagation()}
          />

        </div>
      )}

    </div>
  );
}
