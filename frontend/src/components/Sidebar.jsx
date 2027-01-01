
import React, { useMemo, useState } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import GroupModal from "./GroupModal";

export default function Sidebar({ activeSection = "chats" }) {
  const { user } = useAuth();

  const {
    chats,
    activeChat,
    setActiveChat,
    refreshChats,
    onlineUsers,
    unreadCounts,
    markChatRead
  } = useChat();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [showGroup, setShowGroup] = useState(false);

  // Search users
  const search = async value => {
    setQuery(value);

    if (!value.trim()) {
      setResults([]);
      return;
    }

    try {
      const { data } = await api.get(
        `/auth/users?search=${encodeURIComponent(value)}`
      );

      setResults(data);
    } catch (error) {
      console.error("User search error:", error);
    }
  };

  // Open user chat
  const openUser = async u => {
    const { data } = await api.post("/chats", {
      userId: u._id
    });

    await refreshChats();

    markChatRead(data._id);
    setActiveChat(data);

    setResults([]);
    setQuery("");
  };

  // Get chat title
  const title = chat =>
    chat.isGroupChat
      ? chat.chatName
      : chat.users.find(
          u => String(u._id) !== String(user?._id)
        )?.name || "Chat";

  // Filter chats
  const visible = useMemo(
    () =>
      chats.filter(
        c =>
          (activeSection !== "groups" || c.isGroupChat) &&
          title(c).toLowerCase().includes(query.toLowerCase())
      ),
    [chats, query, user, activeSection]
  );

  // Open chat and clear unread counter
  const openChat = chat => {
    markChatRead(chat._id);
    setActiveChat(chat);
  };

  return (
    <aside className="sidebar">

      {/* SEARCH BAR */}
      <div className="sidebar-top">
        <div className="search-box">
          <span>⌕</span>

          <input
            value={query}
            onChange={e => search(e.target.value)}
            placeholder="Search chats..."
          />
        </div>
      </div>

      {/* SEARCH RESULTS */}
      {results.length > 0 && (
        <div className="search-results">
          {results.map(u => (
            <button
              key={u._id}
              onClick={() => openUser(u)}
            >
              <span className="avatar">
                {u.name[0]}
              </span>

              <span>
                {u.name}
                <small>{u.email}</small>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* CHAT LIST */}
      <div className="chat-list">

        {visible.map(chat => {
          const other = chat.users.find(
            u => String(u._id) !== String(user?._id)
          );

          const unreadCount = unreadCounts[chat._id] || 0;

          return (
            <button
              key={chat._id}
              className={`chat-item ${
                activeChat?._id === chat._id ? "active" : ""
              }`}
              onClick={() => openChat(chat)}
            >

              {/* AVATAR */}
              <span className="avatar">
                {(chat.isGroupChat
                  ? chat.chatName
                  : other?.name || "?")[0]}
              </span>

              {/* CHAT DETAILS */}
              <span className="chat-item-copy">
                <strong>{title(chat)}</strong>

                <small>
                  {chat.latestMessage?.content ||
                    "Start a conversation"}
                </small>
              </span>

              {/* ONLINE + UNREAD COUNTER */}
              <span className="chat-item-side">

                {!chat.isGroupChat &&
                  onlineUsers.includes(other?._id) && (
                    <i className="online-dot" />
                  )}

                {unreadCount > 0 && (
                  <span className="unread-badge">
                    {unreadCount > 99
                      ? "99+"
                      : unreadCount}
                  </span>
                )}

              </span>

            </button>
          );
        })}

        {visible.length === 0 && (
          <p className="empty-hint">
            No conversations yet. Search for someone to say hello.
          </p>
        )}

      </div>

      {/* SIDEBAR BOTTOM */}
      <div className="sidebar-heading">
        <span>
          {activeSection === "groups" ? "YOUR GROUPS" : ""}
        </span>

        <button
          className="compose-btn"
          title="Create group"
          onClick={() => setShowGroup(true)}
        >
          ＋
        </button>
      </div>

      {/* GROUP MODAL */}
      {showGroup && (
        <GroupModal
          onClose={() => setShowGroup(false)}
        />
      )}

    </aside>
  );
}
