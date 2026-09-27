import { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { openPath } from "@tauri-apps/plugin-opener";
import { register, unregister } from "@tauri-apps/plugin-global-shortcut";
import "./overlay.css";

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

const OLLAMA_URL = "http://localhost:11434/api/chat";

type ActionType = "chat" | "rewrite" | "summarize" | "expand" | "shorten" | "code" | "email";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function loadHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem("rony-local-assistant-history");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function askOllama(messages: ChatMessage[]) {
  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama3.2",
      messages: [
        {
          role: "system",
          content: "You are a helpful local desktop assistant. Use the user's context, be concise, practical, and helpful, and keep answers actionable.",
        },
        ...messages,
      ],
      stream: false,
      options: { temperature: 0.4 },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Ollama request failed: ${text || response.statusText}`);
  }

  const data = await response.json();
  return data.message?.content?.trim() || "No response returned by the model.";
}

function buildPrompt(mode: ActionType, userInput: string, context: string, activeApp: string) {
  const trimmed = userInput.trim();
  const baseContext = context.trim() ? `\n\nContext:\n${context.trim()}` : "";
  const appContext = activeApp.trim() ? `\n\nActive app / window:\n${activeApp.trim()}` : "";

  switch (mode) {
    case "rewrite":
      return `Rewrite this text to be clearer, polished, and more professional.${appContext}${baseContext}\n\nText:\n${trimmed}`;
    case "summarize":
      return `Summarize the following text into concise bullet points or a short summary.${appContext}${baseContext}\n\nText:\n${trimmed}`;
    case "expand":
      return `Expand this text and make it more detailed, complete, and useful.${appContext}${baseContext}\n\nText:\n${trimmed}`;
    case "shorten":
      return `Shorten this text without losing meaning. Keep it concise and clear.${appContext}${baseContext}\n\nText:\n${trimmed}`;
    case "code":
      return `Help me write or improve the code below. Explain briefly if needed.${appContext}${baseContext}\n\nCode:\n${trimmed}`;
    case "email":
      return `Draft a polished email based on the content below. Keep it natural and professional.${appContext}${baseContext}\n\nContent:\n${trimmed}`;
    default:
      return `You are a helpful local assistant. Use the provided context and answer the user's request. ${appContext}${baseContext}\n\nUser request:\n${trimmed}`;
  }
}

export default function App() {
  const [isOpen, setIsOpen] = useState(true);
  const [mode, setMode] = useState<ActionType>("chat");
  const [input, setInput] = useState("");
  const [context, setContext] = useState("Clipboard or selected text will appear here.");
  const [activeApp, setActiveApp] = useState("Current app: Desktop assistant");
  const [response, setResponse] = useState("Ready to help.");
  const [filePath, setFilePath] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [hotkeyState, setHotkeyState] = useState("Ready");
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadHistory());
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    localStorage.setItem("rony-local-assistant-history", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();

      if (transcript) {
        setInput((current) => (current ? `${current} ${transcript}`.trim() : transcript));
      }
    };
    recognition.onerror = (event) => {
      setResponse(`Speech recognition error: ${event.error}`);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    const win = getCurrentWindow();
    void win.setAlwaysOnTop(true);

    const activateAssistant = async () => {
      setIsOpen(true);
      await win.show();
      await win.setFocus();

      if (voiceEnabled && recognitionRef.current) {
        setTimeout(() => {
          setIsListening(true);
          recognitionRef.current?.start();
        }, 250);
      }

      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setContext((current) => current.trim() === "Clipboard or selected text will appear here." ? text : `${current}\n\n--- clipboard ---\n${text}`);
          setInput((current) => current || text);
        }
      } catch {
        // Nothing to do; the user can paste manually.
      }
    };

    const syncWindowVisibility = (next: boolean) => {
      if (next) {
        void activateAssistant();
      } else {
        setIsOpen(false);
        void win.hide();
      }
    };

    const toggleAssistant = () => {
      syncWindowVisibility(!isOpen);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.altKey && event.code === "Space") {
        toggleAssistant();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    register("Ctrl+Alt+Space", (event) => {
      if (event.state === "Pressed") {
        syncWindowVisibility(!isOpen);
      }
    })
      .then(() => setHotkeyState("Global shortcut active"))
      .catch(() => {
        setHotkeyState("Fallback shortcut active");
      });

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unregister("Ctrl+Alt+Space").catch(() => undefined);
    };
  }, [isOpen]);

  const speakResponse = (text: string) => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    if (!recognitionRef.current) {
      setResponse("Speech recognition is not available in this browser environment.");
      return;
    }

    setIsListening(true);
    recognitionRef.current.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const readClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setContext(text || "Clipboard is empty.");
      setInput((current) => current || text || current);
    } catch {
      setContext("Clipboard access blocked. Paste text manually or press Ctrl+V.");
    }
  };

  const readFile = async () => {
    if (!filePath.trim()) {
      setResponse("Add a file path first.");
      return;
    }

    try {
      const text = await readTextFile(filePath.trim());
      setContext(text || "File is empty.");
      setInput((current) => current || text || current);
      setResponse(`Loaded file: ${filePath}`);
    } catch (error) {
      setResponse(`Could not read file: ${String(error)}`);
    }
  };

  const writeFile = async () => {
    if (!filePath.trim()) {
      setResponse("Add a file path first.");
      return;
    }

    try {
      await writeTextFile(filePath.trim(), response || input);
      setResponse(`Saved to ${filePath}`);
    } catch (error) {
      setResponse(`Could not save file: ${String(error)}`);
    }
  };

  const handleAsk = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput) {
      setResponse("Enter a request or paste some text first.");
      return;
    }

    const prompt = buildPrompt(mode, trimmedInput, context, activeApp);
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: prompt }];

    setMessages(nextMessages);
    setIsBusy(true);
    setResponse("Thinking...");

    try {
      const result = await askOllama(nextMessages);
      const assistantMessage = { role: "assistant" as const, content: result };
      setMessages([...nextMessages, assistantMessage]);
      setResponse(result);
      speakResponse(result);
    } catch (error) {
      setResponse(`Local model error: ${String(error)}`);
    } finally {
      setIsBusy(false);
    }
  };

  const quickAction = async (nextMode: ActionType) => {
    setMode(nextMode);
    if (!input.trim()) {
      setResponse("Add text or paste content, then run the action.");
      return;
    }

    const prompt = buildPrompt(nextMode, input, context, activeApp);
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: prompt }];

    setMessages(nextMessages);
    setIsBusy(true);
    setResponse("Working...");

    try {
      const result = await askOllama(nextMessages);
      const assistantMessage = { role: "assistant" as const, content: result };
      setMessages([...nextMessages, assistantMessage]);
      setResponse(result);
      speakResponse(result);
    } catch (error) {
      setResponse(`Action failed: ${String(error)}`);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="assistant-shell">
      <div className={`assistant-window ${isOpen ? "visible" : "hidden"}`}>
        <div className="assistant-header">
          <div>
            <div className="assistant-title">Local AI Helper</div>
            <div className="assistant-status">{hotkeyState}</div>
          </div>
          <button
            className="mini-button"
            onClick={() => {
              const win = getCurrentWindow();
              setIsOpen(false);
              void win.hide();
            }}
          >
            Hide
          </button>
        </div>

        <div className="action-row">
          {(["chat", "rewrite", "summarize", "expand", "shorten", "code", "email"] as ActionType[]).map((action) => (
            <button
              key={action}
              className={mode === action ? "chip active" : "chip"}
              onClick={() => {
                setMode(action);
                if (action !== "chat") {
                  void quickAction(action);
                }
              }}
            >
              {action}
            </button>
          ))}
        </div>

        <label className="field-label">Active app</label>
        <input
          className="text-input compact"
          value={activeApp}
          onChange={(e) => setActiveApp(e.target.value)}
          placeholder="Current app: Desktop assistant"
        />

        <label className="field-label">Context</label>
        <textarea
          className="text-input"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={4}
        />

        <div className="inline-actions">
          <button onClick={readClipboard}>Paste clipboard</button>
          <button onClick={() => setActiveApp("Current app: Desktop assistant")}>Set app context</button>
        </div>

        <label className="field-label">Your request</label>
        <textarea
          className="text-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={5}
          placeholder="Type a request, paste text, or ask for writing help..."
        />

        <div className="inline-actions">
          <button onClick={handleAsk} disabled={isBusy}>{isBusy ? "Working..." : "Ask local model"}</button>
          <button onClick={() => navigator.clipboard.writeText(response).catch(() => undefined)}>Copy result</button>
          <button onClick={() => setMessages([])}>Clear chat</button>
          <button onClick={() => setVoiceEnabled((current) => !current)}>{voiceEnabled ? "Voice on" : "Voice off"}</button>
          <button onClick={() => (isListening ? stopListening() : startListening())}>{isListening ? "Stop listening" : "Listen"}</button>
          <button onClick={() => speakResponse(response)}>Speak answer</button>
        </div>

        <div className="history-box">
          {messages.length === 0 ? (
            <div className="history-empty">No conversation yet.</div>
          ) : (
            messages.slice(-6).map((msg, index) => (
              <div key={`${msg.role}-${index}`} className={`history-message ${msg.role}`}>
                <strong>{msg.role === "user" ? "You" : "Assistant"}</strong>
                <span>{msg.content}</span>
              </div>
            ))
          )}
        </div>

        <label className="field-label">File helper</label>
        <div className="file-row">
          <input
            value={filePath}
            onChange={(e) => setFilePath(e.target.value)}
            placeholder="C:\\path\\to\\file.txt"
          />
        </div>

        <div className="inline-actions">
          <button onClick={readFile}>Read file</button>
          <button onClick={writeFile}>Write file</button>
          <button onClick={() => openPath(filePath || ".")}>Open folder</button>
        </div>

        <label className="field-label">Result</label>
        <div className="result-box">{response}</div>
      </div>

      {!isOpen && (
        <button
          className="floating-toggle"
          onClick={async () => {
            const win = getCurrentWindow();
            setIsOpen(true);
            await win.show();
            await win.setFocus();

            if (voiceEnabled && recognitionRef.current) {
              setTimeout(() => {
                setIsListening(true);
                recognitionRef.current?.start();
              }, 250);
            }

            try {
              const text = await navigator.clipboard.readText();
              if (text && text.trim()) {
                setContext((current) => current.trim() === "Clipboard or selected text will appear here." ? text : `${current}\n\n--- clipboard ---\n${text}`);
                setInput((current) => current || text);
              }
            } catch {
              // ignore clipboard access issues
            }
          }}
        >
          Open AI
        </button>
      )}
    </div>
  );
}
