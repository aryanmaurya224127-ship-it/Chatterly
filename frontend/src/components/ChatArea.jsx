import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import MessageBubble from "./MessageBubble";
import TypingDots from "./TypingDots";
import api from "../utils/api";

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
    searchMessages,
    setMessages,
    setActiveChat
  } = useChat();

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [search, setSearch] = useState("");
  const [expiryDays, setExpiryDays] = useState(0);

  const imageInput = useRef(null);
  const bottom = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    if (bottom.current) {
      bottom.current.scrollIntoView({
        behavior: "smooth"
      });
    }
  }, [messages, typingUser]);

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

  const other = activeChat.users.find(
    u => u._id !== user?._id
  );

  const title = activeChat.isGroupChat
    ? activeChat.chatName
    : other?.name || "Conversation";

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
    } catch {
      setText(value);
    }
  };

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

  return (
    <main className="chat-area">
      <header className="chat-header">
        <button
          type="button"
          className="mobile-back-btn"
          onClick={() => setActiveChat(null)}
          aria-label="Back to chats"
        >
          ‹
        </button>

        <div className="chat-person">
          <span className="avatar large-avatar">
            {title[0]}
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

        <div className="header-actions">
          <span className="secure-label">
            ✦ Private space
          </span>
        </div>
      </header>

      <section className="messages">
        <div className="chat-tools">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search messages..."
            onKeyDown={async e => {
              if (e.key === "Enter" && search.trim()) {
                const found = await searchMessages(search);

                alert(
                  found.map(
                    m => `${m.sender?.name}: ${m.content}`
                  ).join("\n") || "No results"
                );
              }
            }}
          />

          <select
            value={expiryDays}
            onChange={e => setExpiryDays(Number(e.target.value))}
          >
            <option value="0">Keep messages</option>
            <option value="1">Delete after 24h</option>
            <option value="7">Delete after 7 days</option>
            <option value="30">Delete after 30 days</option>
          </select>
        </div>

        {hasMore && (
          <button
            className="load-older"
            disabled={loadingOlder}
            onClick={loadOlder}
          >
            {loadingOlder
              ? "Loading…"
              : "Load earlier messages"}
          </button>
        )}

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

            {messages.map(m => (
              <MessageBubble
                key={m._id}
                message={m}
                onReply={setReplyTo}
              />
            ))}

            <TypingDots name={typingUser} />
          </>
        )}

        <div ref={bottom} />
      </section>

      {replyTo && (
        <div className="replying">
          Replying to {replyTo.sender?.name}:{" "}
          {replyTo.content.slice(0, 80)}

          <button
            type="button"
            onClick={() => setReplyTo(null)}
          >
            ×
          </button>
        </div>
      )}

      <form className="composer" onSubmit={submit}>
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
          onChange={async e => {
            const file = e.target.files?.[0];

            if (!file) return;

            try {
              const img = new Image();

              img.onload = async () => {
                const canvas = document.createElement("canvas");

                const scale = Math.min(
                  1,
                  1000 / Math.max(img.width, img.height)
                );

                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);

                canvas
                  .getContext("2d")
                  .drawImage(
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
              };

              img.src = URL.createObjectURL(file);
            } catch {
              alert("Could not compress image");
            }

            e.target.value = "";
          }}
        />

        <input
          value={text}
          onChange={typing}
          placeholder="Write a message..."
          maxLength={5000}
        />

        <button
          className="send-btn"
          disabled={!text.trim()}
          aria-label="Send message"
        >
          ➤
        </button>
      </form>

      <div className="composer-foot">
        Press Enter to send

        <span>
          Chatterly · made for meaningful conversations
        </span>
      </div>
    </main>
  );
}