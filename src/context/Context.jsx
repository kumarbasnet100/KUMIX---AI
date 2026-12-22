import { createContext, useEffect, useRef, useState } from "react";
import run from "../config/gemini";

export const Context = createContext();

const ContextProvider = (props) => {
  const [input, setInput] = useState("");
  const [chats, setChats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("conversations")) || [];
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState(null);
  const [pending, setPending] = useState(null); // question being answered
  const [error, setError] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    localStorage.setItem("conversations", JSON.stringify(chats));
  }, [chats]);

  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];

  const newChat = () => {
    if (busy.current) return;
    setActiveId(null);
    setError("");
  };

  const loadChat = (id) => {
    if (busy.current) return;
    setActiveId(id);
    setError("");
  };

  const onSent = async (prompt) => {
    const text = prompt ?? input;
    if (busy.current || !text.trim()) return;
    busy.current = true;
    setPending(text);
    setError("");
    setInput("");

    const history = messages.flatMap((m) => [
      { role: "user", parts: [{ text: m.prompt }] },
      { role: "model", parts: [{ text: m.response }] },
    ]);

    try {
      const response = await run(text, history);
      const message = { prompt: text, response };

      if (activeId === null) {
        const id = Date.now();
        setChats((prev) => [...prev, { id, messages: [message] }]);
        setActiveId(id);
      } else {
        setChats((prev) =>
          prev.map((c) =>
            c.id === activeId ? { ...c, messages: [...c.messages, message] } : c
          )
        );
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
      setInput(text); // so you can resend it
    } finally {
      setPending(null);
      busy.current = false;
    }
  };

  const contextValue = {
    chats, messages, pending, error,
    onSent, loadChat, newChat, input, setInput,
  };

  return (
    <Context.Provider value={contextValue}>
      {props.children}
    </Context.Provider>
  );
};

export default ContextProvider;