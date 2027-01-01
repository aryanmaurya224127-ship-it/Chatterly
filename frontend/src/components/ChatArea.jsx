
import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import MessageBubble from "./MessageBubble";
import TypingDots from "./TypingDots";

export default function ChatArea() {
  const { user } = useAuth();

  const {
    activeChat,
    messages,
    sendMessage,
    socket,
    typingUser,
    onlineUsers,
    loadOlder,
    hasMore,
    loadingOlder,
    setActiveChat
  } = useChat();

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [expiryDays, setExpiryDays] = useState(0);
  const [showExpiryMenu, setShowExpiryMenu] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  // Save message expiry for each chat
const handleExpiryChange = days => {
  setExpiryDays(days);

  if (activeChat?._id) {
    localStorage.setItem(
      `chatterly-expiry-${activeChat._id}`,
      String(days)
    );
  }
};

  const imageInput = useRef(null);
  const bottom = useRef(null);
  const timer = useRef(null);

  // Scroll to latest message
  useEffect(() => {
    bottom.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, typingUser]);

  // Reset chat input and menus when changing chat
  useEffect(() => {
  setText("");
  setReplyTo(null);
  setShowEmoji(false);
  setShowExpiryMenu(false);

  if (activeChat?._id) {
    const savedExpiry = localStorage.getItem(
      `chatterly-expiry-${activeChat._id}`
    );

    setExpiryDays(
      savedExpiry !== null ? Number(savedExpiry) : 0
    );
  }
}, [activeChat?._id]);
  // Empty chat screen
  if (!activeChat) {
    return (
      <main className="chat-empty">
        <div className="empty-art">✳</div>

        <h1>
          Your conversations, <em>closer.</em>
        </h1>

        <p>
          Choose a chat from the sidebar or search for someone new.
        </p>

        <span className="encryption-note">
          ✦ A little space for your everyday conversations
        </span>
      </main>
    );
  }

  // Find the other user
  const other = activeChat.users.find(
    u => String(u._id) !== String(user?._id)
  );

  // Chat title
  const title = activeChat.isGroupChat
    ? activeChat.chatName
    : other?.name || "Conversation";

  // Send text message
  const submit = async e => {
    e.preventDefault();

    if (!text.trim()) return;

    const value = text;

    setText("");

    socket.current?.emit("stop_typing", {
      roomId: activeChat._id
    });

    clearTimeout(timer.current);

    try {
      await sendMessage(
        value,
        replyTo?._id,
        expiryDays
      );

      setReplyTo(null);
      setShowEmoji(false);
    } catch (error) {
      setText(value);

      alert(
        error.response?.data?.message ||
        "Message could not be sent"
      );
    }
  };

  // Typing handler
  const typing = e => {
    setText(e.target.value);

    if (!activeChat) return;

    socket.current?.emit("typing", {
      roomId: activeChat._id
    });

    clearTimeout(timer.current);

    timer.current = setTimeout(() => {
      socket.current?.emit("stop_typing", {
        roomId: activeChat._id
      });
    }, 1200);
  };

  // Add emoji to message
  const addEmoji = emoji => {
    setText(current => current + emoji);
    setShowEmoji(false);
  };

  // Upload and compress image
  const shareImage = async e => {
    const file = e.target.files?.[0];

    if (!file) return;

    try {
      if (!file.type.startsWith("image/")) {
        alert("Please select an image");
        return;
      }

      const img = new Image();
      const imageUrl = URL.createObjectURL(file);

      img.onload = async () => {
        try {
          const canvas = document.createElement("canvas");

          const scale = Math.min(
            1,
            1000 / Math.max(img.width, img.height)
          );

          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);

          const ctx = canvas.getContext("2d");

          if (!ctx) {
            throw new Error("Canvas is not supported");
          }

          ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
          );

          const data = canvas.toDataURL(
            "image/jpeg",
            0.65
          );

          if (data.length > 350000) {
            alert(
              "Image is too large after compression (max 250KB)."
            );
            return;
          }

          await sendMessage(
            "📷 Image",
            null,
            expiryDays,
            data
          );
        } catch (error) {
          alert(
            error.response?.data?.message ||
            "Could not send image"
          );
        } finally {
          URL.revokeObjectURL(imageUrl);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        alert("Could not load image");
      };

      img.src = imageUrl;
    } catch {
      alert("Could not compress image");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <main className="chat-area">

      {/* Single Chat Header */}
      <header className="chat-header">

        {/* Back Button */}
        <button
          type="button"
          className="mobile-back-btn"
          onClick={() => setActiveChat(null)}
          aria-label="Back to chats"
        >
          ←
        </button>

        {/* User Details */}
        <div className="chat-person">

          <span className="avatar large-avatar">
            {title?.[0]?.toUpperCase() || "U"}
          </span>

          <div>
            <h2>{title}</h2>

            <small>
              {activeChat.isGroupChat
                ? `${activeChat.users.length} members`
                : onlineUsers.includes(other?._id)
                ? "● Online"
                : "Offline"}
            </small>
          </div>

        </div>

        {/* Header Actions: Private Space + Triple Dot */}
        <div className="header-actions">

          <span className="secure-label">
            ✦ Private space
          </span>

          {/* Triple Dot Menu */}
          <div className="chat-options-wrapper">

            <button
              type="button"
              className="chat-options-btn"
              onClick={() => setShowExpiryMenu(prev => !prev)}
              aria-label="Chat options"
              aria-expanded={showExpiryMenu}
            >
              ⋮
            </button>

            {/* Message Expiry Dropdown */}
            {showExpiryMenu && (
              <div className="chat-options-menu">

                <div className="chat-options-title">
                  Message Expiry
                </div>

                {[
                  { days: 0, label: "Keep messages" },
                  { days: 1, label: "Delete after 24h" },
                  { days: 7, label: "Delete after 7 days" },
                  { days: 30, label: "Delete after 30 days" }
                ].map(option => (
                  <label
                    className="expiry-option"
                    key={option.days}
                  >
                    <span>{option.label}</span>

                    <input
                      type="radio"
                      name="messageExpiry"
                      checked={expiryDays === option.days}
                      onChange={() => handleExpiryChange(option.days)}
                    />
                  </label>
                ))}

              </div>
            )}

          </div>
        </div>

      </header>

      {/* Messages Section - No Header or Triple Dot Here */}
      <section className="messages">

        {/* Load Older Messages */}
        {hasMore && (
          <button
            type="button"
            className="load-older"
            disabled={loadingOlder}
            onClick={loadOlder}
          >
            {loadingOlder
              ? "Loading…"
              : "Load earlier messages"}
          </button>
        )}

        {/* Empty Chat Welcome */}
        {messages.length === 0 ? (

          <div className="welcome-panel">

            <div className="welcome-bubbles">

              <div className="welcome-bubble blue">
                •••
              </div>

              <div className="welcome-bubble purple">
                •••
              </div>

            </div>

            <h1>
              Welcome to <em>Chatterly!</em> 🚀
            </h1>

            <p>
              Start a conversation with {title}
            </p>

          </div>

        ) : (

          <>
            <div className="date-chip">
              MESSAGES
            </div>

            {/* Message List */}
            {messages.map(m => (
              <MessageBubble
                key={m._id}
                message={m}
                onReply={setReplyTo}
              />
            ))}

            {/* Typing Indicator */}
            <TypingDots name={typingUser} />
          </>

        )}

        <div ref={bottom} />

      </section>

      {/* Reply Preview */}
      {replyTo && (
        <div className="replying">

          <div>
            <strong>
              Replying to {replyTo.sender?.name}
            </strong>

            <p>
              {replyTo.content?.slice(0, 80)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setReplyTo(null)}
            aria-label="Cancel reply"
          >
            ×
          </button>

        </div>
      )}

      {/* Message Composer */}
      <form className="composer" onSubmit={submit}>

        {/* Image Upload Button */}
        <button
          type="button"
          className="send-btn"
          onClick={() => imageInput.current?.click()}
          title="Share compressed image"
        >
          ＋
        </button>

        <input
          ref={imageInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={shareImage}
        />

        {/* Emoji Picker */}
        <div className="emoji-wrapper">

          <button
            type="button"
            className="emoji-toggle"
            onClick={() => setShowEmoji(prev => !prev)}
            title="Choose emoji"
            aria-label="Choose emoji"
            aria-expanded={showEmoji}
          >
            😀
          </button>

          {showEmoji && (
            <div className="emoji-picker">

              {[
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
              ].map((emoji, index) => (
                <button
                  key={`${emoji}-${index}`}
                  type="button"
                  onClick={() => addEmoji(emoji)}
                  title={`Add ${emoji}`}
                >
                  {emoji}
                </button>
              ))}

            </div>
          )}

        </div>

        {/* Text Input */}
        <input
          value={text}
          onChange={typing}
          placeholder="Write a message..."
          maxLength={500}
        />

        {/* Send Button */}
        <button
          type="submit"
          className="send-btn"
          disabled={!text.trim()}
          aria-label="Send message"
        >
          ➤
        </button>

      </form>

      {/* Footer */}
      <div className="composer-foot">

        Press Enter to send

        <span>
          Chatterly · made for meaningful conversations
        </span>

      </div>

    </main>
  );
}
