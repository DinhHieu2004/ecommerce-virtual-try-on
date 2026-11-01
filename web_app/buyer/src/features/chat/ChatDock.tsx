import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bot, MessageCircle, Send, X } from "lucide-react";
import { useChat } from "./ChatProvider";
import { getAccessToken } from "../auth/api/authApi";
import {
  buildChatWebSocketUrl,
  createConversation,
  markConversationRead,
  loadConversationMessages,
  loadMyConversations,
  sendAiMessage,
  sendMessage,
} from "./api";
import type { AiChatTurn, ChatMessage, Conversation } from "./types";
import "./ChatDock.css";

const formatTime = (value: string | undefined, language: string) => {
  if (!value) return "";

  return new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const getDisplayName = (conversation: Conversation, fallback: string) =>
  conversation.conversationName ||
  conversation.participants
    .map((participant) => [participant.firstName, participant.lastName].filter(Boolean).join(" "))
    .find(Boolean) ||
  fallback;

type ChatMode = "direct" | "ai";

interface AiUiMessage {
  id: string;
  role: AiChatTurn["role"];
  content: string;
  createdDate?: string;
}

export const ChatDock = () => {
  const { t, i18n } = useTranslation();
  const { isOpen, activeTarget, closeChat, toggleChat } = useChat();
  const [mode, setMode] = useState<ChatMode>("direct");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiMessages, setAiMessages] = useState<AiUiMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);

  const isAuthenticated = Boolean(getAccessToken());
  const activeConversation = conversation;
  const activeConversationId = activeConversation?.id ?? null;
  const isAiMode = mode === "ai";
  const canCompose = isAuthenticated && (isAiMode || Boolean(activeConversation || activeTarget));
  const displayedError = !isAuthenticated ? t("chat.loginRequired") : error;
  const chatTitle = isAiMode
    ? t("chat.aiAssistant")
    : activeConversation
    ? getDisplayName(activeConversation, t("chat.conversationFallback"))
    : activeTarget?.title || t("chat.defaultTitle");
  const chatSubtitle = isAiMode
    ? t("chat.aiProvider")
    : activeTarget?.threadLabel || activeTarget?.referenceId || activeTarget?.threadType || null;

  const unreadCount = useMemo(() => {
    return conversations.reduce((sum, item) => sum + (item.unreadCount ?? 0), 0);
  }, [conversations]);

  const upsertConversation = (nextConversation: Conversation) => {
    setConversations((current) => [
      nextConversation,
      ...current.filter((item) => item.id !== nextConversation.id),
    ]);
  };

  useEffect(() => {
    if (!isOpen || !isAuthenticated) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRefreshTick((current) => current + 1);
    }, 12000);

    return () => window.clearInterval(intervalId);
  }, [isAuthenticated, isOpen]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) {
      return;
    }

    const refreshRecent = async () => {
      try {
        const data = await loadMyConversations();
        setConversations(data);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("chat.loadListError"));
      }
    };

    void refreshRecent();
  }, [isAuthenticated, isOpen, refreshTick, t]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) {
      return;
    }

    let cancelled = false;

    const initConversation = async () => {
      if (!activeTarget) {
        setConversation(null);
        setMessages([]);
        return;
      }

      setLoading(true);
      setError(null);
      setMessages([]);
      setConversation(null);

      try {
        const currentConversation = await createConversation(activeTarget.participantId);
        if (cancelled) return;

        setConversation(currentConversation);
        upsertConversation(currentConversation);

        const history = await loadConversationMessages(currentConversation.id);
        if (cancelled) return;

        const orderedHistory = history.slice().reverse();
        setMessages(orderedHistory);
        const updatedConversation = await markConversationRead(currentConversation.id);
        if (!cancelled) {
          upsertConversation(updatedConversation);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : t("chat.loadConversationError"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void initConversation();

    return () => {
      cancelled = true;
    };
  }, [activeTarget, isAuthenticated, isOpen, t]);

  useEffect(() => {
    const url = buildChatWebSocketUrl(activeConversationId);
    if (!url || !activeConversationId || !isOpen || !isAuthenticated) {
      return;
    }

    const socket = new WebSocket(url);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const incoming = JSON.parse(event.data) as ChatMessage;
        if (incoming.conversationId !== activeConversationId) {
          return;
        }

        setMessages((current) => {
          if (current.some((message) => message.id === incoming.id)) {
            return current;
          }

          return [...current, incoming];
        });
        void markConversationRead(activeConversationId)
          .then((updatedConversation) => {
            upsertConversation(updatedConversation);
          })
          .catch(() => {
            // Ignore read-receipt failures in the live stream path.
          });
      } catch {
        // Ignore malformed payloads from the websocket channel.
      }
    };

    socket.onerror = () => {
      setError(t("chat.connectionError"));
    };

    return () => {
      socket.close();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [activeConversationId, isAuthenticated, isOpen, t]);

  const handleSend = async () => {
    if (!isAuthenticated) {
      setError(t("chat.loginRequired"));
      return;
    }

    if (!draft.trim() || (!isAiMode && !activeConversationId)) {
      return;
    }

    if (isAiMode) {
      await handleAiSend();
      return;
    }

    const conversationId = activeConversationId;
    if (!conversationId) {
      return;
    }

    const payload = {
      conversationId,
      message: draft.trim(),
    };

    setSending(true);
    setError(null);

    try {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify(payload));
      } else {
        const created = await sendMessage(payload);
        setMessages((current) => [...current, created]);
      }

      setDraft("");
      const updatedConversation = await markConversationRead(conversationId);
      upsertConversation(updatedConversation);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : t("chat.sendError"));
    } finally {
      setSending(false);
    }
  };

  const handleAiSend = async () => {
    const content = draft.trim();
    if (!content) {
      return;
    }

    const userMessage: AiUiMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      createdDate: new Date().toISOString(),
    };

    const history: AiChatTurn[] = aiMessages.slice(-12).map((message) => ({
      role: message.role,
      content: message.content,
    }));

    setAiMessages((current) => [...current, userMessage]);
    setDraft("");
    setSending(true);
    setError(null);

    try {
      const response = await sendAiMessage({
        message: content,
        history,
      });

      setAiMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.message,
          createdDate: response.createdDate,
        },
      ]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : t("chat.aiError"));
    } finally {
      setSending(false);
    }
  };

  const handleSelectConversation = async (selected: Conversation) => {
    setMode("direct");
    setConversation(selected);
    setError(null);
    setLoading(true);

    try {
      const history = await loadConversationMessages(selected.id);
      const orderedHistory = history.slice().reverse();
      setMessages(orderedHistory);
      const updatedConversation = await markConversationRead(selected.id);
      upsertConversation(updatedConversation);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("chat.loadChatError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="chat-launcher" onClick={toggleChat} aria-label={t("chat.open")}>
        <MessageCircle size={20} />
        {unreadCount > 0 ? <span className="chat-launcher-badge">{unreadCount}</span> : null}
      </button>

      {isOpen ? (
        <aside className="chat-dock">
          <div className="chat-dock-header">
            <div>
              <p className="chat-kicker">{t("chat.title")}</p>
              <h2>{chatTitle}</h2>
            </div>
            <button className="chat-close-btn" onClick={closeChat} aria-label={t("chat.close")}>
              <X size={18} />
            </button>
          </div>

          {activeTarget && !activeConversation ? (
            <div className="chat-active-chip">
              <span>{t("chat.messagingWith")}</span>
              <strong>{activeTarget.title}</strong>
              {chatSubtitle ? <small>{chatSubtitle}</small> : null}
            </div>
          ) : null}

          <div className="chat-dock-body">
            <aside className="chat-sidebar">
              <div className="chat-sidebar-heading">
                <div>
                  <p className="chat-section-label">{t("chat.conversations")}</p>
                  <h3>{t("chat.recentMessages")}</h3>
                </div>
                <span className="chat-section-count">{conversations.length}</span>
              </div>

              <button
                className={`chat-ai-entry ${isAiMode ? "active" : ""}`}
                onClick={() => {
                  setMode("ai");
                  setError(null);
                }}
              >
                <span className="chat-ai-icon">
                  <Bot size={16} />
                </span>
                <span>
                  <strong>{t("chat.aiAssistant")}</strong>
                  <small>{t("chat.aiProvider")}</small>
                </span>
              </button>

              <div className="chat-conversation-list">
                {conversations.length > 0 ? (
                  conversations.map((item) => {
                    const isUnread = (item.unreadCount ?? 0) > 0 && item.id !== activeConversation?.id;

                    return (
                      <button
                        key={item.id}
                        className={`chat-conversation-item ${activeConversation?.id === item.id ? "active" : ""}`}
                        onClick={() => void handleSelectConversation(item)}
                      >
                        <div className="chat-avatar">
                          {item.conversationAvatar ? <img src={item.conversationAvatar} alt="" /> : <span>?</span>}
                        </div>
                        <div className="chat-conversation-meta">
                          <div className="chat-conversation-title-row">
                            <strong>{getDisplayName(item, t("chat.conversationFallback"))}</strong>
                            {isUnread ? <span className="chat-unread-dot" /> : null}
                          </div>
                          <span>{item.type}</span>
                          <small>{formatTime(item.modifiedDate, i18n.language)}</small>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="chat-empty-state compact">{t("chat.noConversations")}</div>
                )}
              </div>
            </aside>

            <section className="chat-thread">
              <div className="chat-thread-top">
                <div>
                  <p className="chat-section-label">{t("chat.content")}</p>
                  <h3>{chatTitle}</h3>
                </div>
                {activeConversation ? (
                  <button
                    className="chat-mini-link"
                    onClick={() => void handleSelectConversation(activeConversation)}
                  >
                    {t("chat.reload")}
                  </button>
                ) : null}
              </div>

              <div className="chat-message-list">
                {isAiMode ? (
                  aiMessages.length > 0 || sending ? (
                    <>
                      {aiMessages.map((message) => (
                        <div key={message.id} className={`chat-message-row ${message.role === "user" ? "me" : ""}`}>
                          <div className="chat-message-bubble">
                            <p>{message.content}</p>
                            <span>{formatTime(message.createdDate, i18n.language)}</span>
                          </div>
                        </div>
                      ))}
                      {sending ? (
                        <div className="chat-message-row">
                          <div className="chat-message-bubble chat-ai-loading">
                            <span className="chat-loading-dots" aria-label={t("chat.aiThinking")}>
                              <i />
                              <i />
                              <i />
                            </span>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="chat-empty-state">{t("chat.aiEmpty")}</div>
                  )
                ) : loading ? (
                  <div className="chat-empty-state">{t("chat.loadingMessages")}</div>
                ) : messages.length > 0 ? (
                  messages.map((message) => (
                    <div key={message.id} className={`chat-message-row ${message.me ? "me" : ""}`}>
                      <div className="chat-message-bubble">
                        <p>{message.message}</p>
                        <span>{formatTime(message.createdDate, i18n.language)}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="chat-empty-state">
                    {canCompose ? t("chat.startConversation") : t("chat.selectConversation")}
                  </div>
                )}
              </div>

              {displayedError ? <div className="chat-error">{displayedError}</div> : null}

              {canCompose ? (
                <div className="chat-compose">
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={t("chat.typeMessage")}
                    rows={3}
                  />
                  <button onClick={() => void handleSend()} disabled={sending || !draft.trim()}>
                    <Send size={16} />
                    {t("chat.send")}
                  </button>
                </div>
              ) : null}
            </section>
          </div>
        </aside>
      ) : null}
    </>
  );
};
