import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import type { ChatTarget } from "./types";

type ChatContextValue = {
  isOpen: boolean;
  activeTarget: ChatTarget | null;
  openChat: (target: ChatTarget) => void;
  closeChat: () => void;
  toggleChat: () => void;
};

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatProvider({ children }: PropsWithChildren) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTarget, setActiveTarget] = useState<ChatTarget | null>(null);

  const value = useMemo<ChatContextValue>(
    () => ({
      isOpen,
      activeTarget,
      openChat: (target) => {
        setActiveTarget(target);
        setIsOpen(true);
      },
      closeChat: () => setIsOpen(false),
      toggleChat: () => setIsOpen((current) => !current),
    }),
    [activeTarget, isOpen],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error("useChat must be used within ChatProvider");
  }

  return context;
}
