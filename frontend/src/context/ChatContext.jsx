
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import api from "../utils/api";

const ChatContext = createContext(null);



export function ChatProvider({ children }) {
  const { user } = useAuth();

  const socketRef = useRef(null);
  const activeChatRef = useRef(null);
  const unreadMessageIds = useRef(new Set());

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  // Unread messages count per chat
  const [unreadCounts, setUnreadCounts] = useState({});

  // Keep active chat reference updated
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Load unread counts for logged-in user
  useEffect(() => {
    if (!user?._id) {
      setUnreadCounts({});
      return;
    }

    const saved = localStorage.getItem(
      `chatterly-unread-${user._id}`
    );

    try {
      setUnreadCounts(saved ? JSON.parse(saved) : {});
    } catch {
      setUnreadCounts({});
    }
  }, [user?._id]);

  // Save unread counts
  useEffect(() => {
    if (!user?._id) return;

    localStorage.setItem(
      `chatterly-unread-${user._id}`,
      JSON.stringify(unreadCounts)
    );
  }, [unreadCounts, user?._id]);

  // Mark a chat as read
  const markChatRead = chatId => {
    if (!chatId) return;

    setUnreadCounts(prev => ({
      ...prev,
      [chatId]: 0
    }));
  };

  // Refresh chat list
  const refreshChats = async () => {
    const { data } = await api.get("/chats");
    setChats(data);
    return data;
  };

  // Socket connection
  useEffect(() => {
    if (!user) {
      setChats([]);
      setActiveChat(null);
      setMessages([]);
      setOnlineUsers([]);
      setTypingUser("");
      return;
    }

    let mounted = true;

    refreshChats().catch(console.error);

    const socket = io(
      import.meta.env.VITE_SOCKET_URL || "http://localhost:5001",
      {
        auth: {
          token: localStorage.getItem("chatterly_token")
        }
      }
    );

    socketRef.current = socket;

    const handleOnline = ({ userId }) => {
      setOnlineUsers(prev =>
        [...new Set([...prev, userId])]
      );
    };

    const handleOffline = ({ userId }) => {
      setOnlineUsers(prev =>
        prev.filter(id => id !== userId)
      );
    };

    const handleNotification = message => {
  if (!mounted) return;

  console.log("📬 MESSAGE NOTIFICATION RECEIVED:", message);

  const chatId = String(
    message.chat?._id || message.chat || ""
  );

  const senderId = String(
    message.sender?._id ||
    message.senderId ||
    ""
  );

  const currentUserId = String(user._id);

  const currentChat = activeChatRef.current;

  const isCurrentChat =
    currentChat &&
    String(currentChat._id) === chatId;

  // Unread count tabhi badhe jab doosre user ka message ho
  // aur chat abhi open na ho
  if (
    chatId &&
    senderId &&
    senderId !== currentUserId &&
    !isCurrentChat &&
    message._id &&
    !unreadMessageIds.current.has(message._id)
  ) {
    unreadMessageIds.current.add(message._id);

    setUnreadCounts(prev => ({
      ...prev,
      [chatId]: (prev[chatId] || 0) + 1
    }));

    console.log("🔴 UNREAD COUNT INCREASED:", chatId);
  }

  refreshChats().catch(console.error);
};
    // Receive new message
    const handleMessage = message => {
      console.log("CHATTERLY MESSAGE RECEIVED:", message);
      if (!mounted) return;

      const chatId = String(
        message.chat?._id || message.chat
      );

      const senderId = String(
        message.sender?._id ||
        message.senderId ||
        message.user?._id ||
        ""
      );

      const currentUserId = String(user._id);

      const currentChat = activeChatRef.current;

      const isCurrentChat =
        currentChat &&
        String(currentChat._id) === chatId;
        console.log("CHAT ID:", chatId);
console.log("SENDER ID:", senderId);
console.log("MY USER ID:", currentUserId);
console.log("ACTIVE CHAT ID:", currentChat?._id);
console.log("IS CURRENT CHAT:", isCurrentChat);

      // Add message to currently open chat
      if (isCurrentChat) {
        setMessages(prev =>
          prev.some(m => m._id === message._id)
            ? prev
            : [...prev, message]
        );
      }

      // Count only incoming messages from other users
      if (
        senderId &&
        senderId !== currentUserId &&
        !isCurrentChat &&
        message._id &&
        !unreadMessageIds.current.has(message._id)
      ) {
        unreadMessageIds.current.add(message._id);

        setUnreadCounts(prev => ({
          ...prev,
          [chatId]: (prev[chatId] || 0) + 1
        }));
      }

      refreshChats().catch(console.error);
    };

    const handleTyping = ({ roomId, name }) => {
      if (
        String(activeChatRef.current?._id) === String(roomId)
      ) {
        setTypingUser(name);
      }
    };

    const handleStopTyping = ({ roomId }) => {
      if (
        String(activeChatRef.current?._id) === String(roomId)
      ) {
        setTypingUser("");
      }
    };

    socket.on("user_online", handleOnline);
    socket.on("user_offline", handleOffline);
    socket.on("message_notification", handleNotification);
    socket.on("message_received", handleMessage);
    socket.on("typing", handleTyping);
    socket.on("stop_typing", handleStopTyping);

    return () => {
      mounted = false;

      socket.off("user_online", handleOnline);
      socket.off("user_offline", handleOffline);
      socket.off("message_notification", handleNotification);
      socket.off("message_received", handleMessage);
      socket.off("typing", handleTyping);
      socket.off("stop_typing", handleStopTyping);

      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [user]);

  // Load messages when chat changes
  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      setTypingUser("");
      return;
    }

    let cancelled = false;

    const socket = socketRef.current;
    const chatId = activeChat._id;

    // Opened chat means user has read its current messages
    markChatRead(chatId);

    socket?.emit("join_chat", chatId);

    setMessages([]);
    setTypingUser("");

    const fetchMessages = async () => {
      try {
        const { data } = await api.get(
          `/messages/${chatId}?limit=50`
        );

        if (!cancelled) {
          setMessages(data);
          setHasMore(data.length === 50);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Message fetching error:", error);
        }
      }
    };

    fetchMessages();

    return () => {
      cancelled = true;
      socket?.emit("leave_chat", chatId);
    };
  }, [activeChat?._id]);

  // Send message
  const sendMessage = async (
    content,
    replyTo = null,
    expiryDays = 0,
    imageData = null
  ) => {
    if (!activeChat) {
      throw new Error("No active chat selected");
    }

    const chatId = activeChat._id;

    const { data } = await api.post("/messages", {
      content,
      chatId,
      replyTo,
      expiryDays,
      imageData
    });

    if (
      String(activeChatRef.current?._id) === String(chatId)
    ) {
      setMessages(prev =>
        prev.some(m => m._id === data._id)
          ? prev
          : [...prev, data]
      );
    }

    socketRef.current?.emit("new_message", {
      ...data,
      chat: {
        _id: chatId,
        users: activeChat.users
      }
    });

    refreshChats().catch(console.error);

    return data;
  };

  // Edit message
  const editMessage = async (messageId, content) => {
    const { data } = await api.patch(
      `/messages/${messageId}`,
      { content }
    );

    setMessages(prev =>
      prev.map(m => m._id === messageId ? data : m)
    );
  };

  // Delete message
  const deleteMessage = async messageId => {
    await api.delete(`/messages/${messageId}`);

    setMessages(prev =>
      prev.filter(m => m._id !== messageId)
    );
  };

  // React to message
  const reactMessage = async (messageId, emoji) => {
    const { data } = await api.post(
      `/messages/${messageId}/reactions`,
      { emoji }
    );

    setMessages(prev =>
      prev.map(m => m._id === messageId ? data : m)
    );
  };

  // Pin message
  const pinMessage = async messageId => {
    const { data } = await api.post(
      `/messages/${messageId}/pin`
    );

    setMessages(prev =>
      prev.map(m =>
        m._id === messageId
          ? { ...m, pinned: data.pinned }
          : m
      )
    );
  };

  // Load older messages
  const loadOlder = async () => {
    if (
      !activeChat ||
      !messages.length ||
      loadingOlder ||
      !hasMore
    ) {
      return;
    }

    setLoadingOlder(true);

    try {
      const { data } = await api.get(
        `/messages/${activeChat._id}?limit=50&before=${messages[0]._id}`
      );

      setMessages(prev => [...data, ...prev]);
      setHasMore(data.length === 50);
    } finally {
      setLoadingOlder(false);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        chats,
        setChats,
        activeChat,
        setActiveChat,
        messages,
        sendMessage,
        refreshChats,
        socket: socketRef,
        onlineUsers,
        typingUser,
        setTypingUser,
        editMessage,
        deleteMessage,
        reactMessage,
        pinMessage,
        loadOlder,
        hasMore,
        loadingOlder,

        // Unread message feature
        unreadCounts,
        markChatRead
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export const useChat = () => useContext(ChatContext);
