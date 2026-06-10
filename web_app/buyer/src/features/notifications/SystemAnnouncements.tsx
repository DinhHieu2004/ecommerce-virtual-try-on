import { useEffect, useState } from "react";
import { getActiveMessages, type NotificationMessageResponse } from "./api";
import "./SystemAnnouncements.css";

export function SystemAnnouncements() {
  const [messages, setMessages] = useState<NotificationMessageResponse[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        setMessages(await getActiveMessages());
      } catch {
        setMessages([]);
      }
    };

    void load();
  }, []);

  if (messages.length === 0) {
    return null;
  }

  return (
    <section className="system-announcements">
      <div className="system-announcement-strip">
        {messages.slice(0, 2).map((notice) => (
          <article key={notice.id} className="system-announcement-pill">
            <strong>{notice.title}</strong>
            <p>{notice.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
