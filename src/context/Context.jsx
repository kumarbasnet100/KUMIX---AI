import { createContext, useEffect, useRef, useState } from "react";
import run, { imagePart } from "../config/gemini";
import { stopSpeaking } from "../config/speech";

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
  const [image, setImage] = useState(null); // attached, not sent yet
  const [pendingImage, setPendingImage] = useState(null);
  const busy = useRef(false);

  useEffect(() => {
    // images are too large for localStorage, so save the text only
    const textOnly = chats.map((c) => ({
      ...c,
      messages: c.messages.map((m) => ({ prompt: m.prompt, response: m.response })),
    }));
    localStorage.setItem("conversations", JSON.stringify(textOnly));
  }, [chats]);

  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];

  const newChat = () => {
    if (busy.current) return;
    stopSpeaking();
    setActiveId(null);
    setError("");
  };

  const loadChat = (id) => {
    if (busy.current) return;
    stopSpeaking();
    setActiveId(id);
    setError("");
  };

  const onSent = async (prompt) => {
    const typed = prompt ?? input;
    const text = typed.trim() || !image ? typed : "Describe this image";
    if (busy.current || !text.trim()) return;
    busy.current = true;
    const attached = image;
    setPending(text);
    setPendingImage(attached);
    setImage(null);
    setError("");
    setInput("");

    const history = messages.flatMap((m) => [
      { role: "user", parts: m.image ? [{ text: m.prompt }, imagePart(m.image)] : [{ text: m.prompt }] },
      { role: "model", parts: [{ text: m.response }] },
    ]);

    try {
      const response = await run(text, history, attached);
      const message = { prompt: text, response, image: attached };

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
      return response; // so a voice prompt can be answered aloud
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
      setInput(text); // so you can resend it
      setImage(attached);
    } finally {
      setPending(null);
      setPendingImage(null);
      busy.current = false;
    }
  };

  const contextValue = {
    chats, messages, pending, error,
    onSent, loadChat, newChat, input, setInput,
    image, setImage, pendingImage,
  };

  return (
    <Context.Provider value={contextValue}>
      {props.children}
    </Context.Provider>
  );
};

export default ContextProvider;