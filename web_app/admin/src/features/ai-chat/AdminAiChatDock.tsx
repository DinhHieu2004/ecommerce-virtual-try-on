import { useState } from "react";
import { useTranslation } from "react-i18next";
import { sendAiMessage, type AiChatTurn } from "./api";
import "./AdminAiChatDock.css";

interface AiUiMessage {
  id: string;
  role: AiChatTurn["role"];
  content: string;
  createdDate?: string;
}

const formatTime = (value: string | undefined, language: string) => {
  if (!value) return "";
  return new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

export function AdminAiChatDock() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AiUiMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    const content = draft.trim();
    if (!content || sending) {
      return;
    }

    const userMessage: AiUiMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
      createdDate: new Date().toISOString(),
    };
    const history = messages.slice(-12).map((message) => ({
      role: message.role,
      content: message.content,
    }));

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setSending(true);
    setError(null);

    try {
      const response = await sendAiMessage({ message: content, history });
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.message,
          createdDate: response.createdDate,
        },
      ]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : t("aiChat.error"));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button className="admin-ai-launcher" onClick={() => setOpen((current) => !current)} aria-label={t("aiChat.open")}>
        AI
      </button>

      {open ? (
        <aside className="admin-ai-dock">
          <header className="admin-ai-header">
            <div>
              <p>{t("aiChat.title")}</p>
              <h2>{t("aiChat.adminTitle")}</h2>
            </div>
            <button onClick={() => setOpen(false)} aria-label={t("aiChat.close")}>
              {t("aiChat.close")}
            </button>
          </header>

          <div className="admin-ai-body">
            {messages.length > 0 || sending ? (
              <>
                {messages.map((message) => (
                  <div key={message.id} className={`admin-ai-row ${message.role === "user" ? "me" : ""}`}>
                    <div className="admin-ai-bubble">
                      <p>{message.content}</p>
                      <span>{formatTime(message.createdDate, i18n.language)}</span>
                    </div>
                  </div>
                ))}
                {sending ? (
                  <div className="admin-ai-row">
                    <div className="admin-ai-bubble admin-ai-loading">
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="admin-ai-empty">{t("aiChat.empty")}</div>
            )}
          </div>

          {error ? <div className="admin-ai-error">{error}</div> : null}

          <div className="admin-ai-compose">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={t("aiChat.placeholder")}
              rows={3}
            />
            <button onClick={() => void handleSend()} disabled={sending || !draft.trim()}>
              {t("aiChat.send")}
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
