import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUpRight, Bot, Check, LoaderCircle, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { answerAppQuestion, detectHelpLang, helpGreeting, type HelpContext } from "@/lib/awqaat-help";
import type { Lang } from "@/lib/i18n";

type Message = { id: number; role: "user" | "assistant"; text: string; topic?: string; source?: "ai" | "guide" };
type HelpTab = "home" | "prayers" | "qibla" | "azan" | "reminder" | "stopwatch" | "settings";
const quick: Record<Lang, Array<{ text: string; query: string }>> = {
  ml: [
    { text: "നിസ്കാരസമയം", query: "ഇന്നത്തെ നിസ്കാരസമയം എന്താണ്?" },
    { text: "GPS സഹായം", query: "GPS എങ്ങനെ ഉപയോഗിക്കാം?" },
    { text: "ഖിബ്ല", query: "ഖിബ്ല കോമ്പസ് എങ്ങനെ ഉപയോഗിക്കാം?" },
    { text: "Azan", query: "Azan recording എങ്ങനെ play ചെയ്യാം?" },
  ],
  en: [
    { text: "Prayer Times", query: "Show today's prayer times" },
    { text: "GPS Help", query: "How do I use GPS?" },
    { text: "Qibla", query: "How do I use Qibla compass?" },
    { text: "Azan", query: "How to play Azan recordings?" },
  ],
  ar: [
    { text: "المواقيت", query: "ما مواقيت الصلاة اليوم؟" },
    { text: "الموقع", query: "كيف أستخدم GPS؟" },
    { text: "القبلة", query: "كيف أستخدم بوصلة القبلة؟" },
    { text: "الأذان", query: "كيف أشغل تسجيل الأذان؟" },
  ],
};
const copy: Record<Lang, { ask: string; subtitle: string; placeholder: string; error: string; guide: string; ai: string; reset: string; privacy: string; open: string }> = {
  ml: { ask: "എന്താണ് അറിയേണ്ടത്?", subtitle: "JAMIA AWQAAT സഹായം", placeholder: "ആപ്പിനെക്കുറിച്ച് ചോദിക്കൂ…", error: "AI താൽക്കാലികമായി ലഭ്യമല്ല. App guide-ന്റെ മറുപടിയാണ് നൽകിയത്.", guide: "Smart App Help", ai: "AI responses enabled", reset: "പുതിയ സംഭാഷണം", privacy: "രഹസ്യ വിവരങ്ങൾ അയയ്ക്കരുത്.", open: "ഈ ഭാഗം തുറക്കുക" },
  en: { ask: "How can I help?", subtitle: "Your JAMIA AWQAAT guide", placeholder: "Ask about the app…", error: "AI is unavailable right now. Showing verified app guidance instead.", guide: "Smart App Help", ai: "AI responses enabled", reset: "New conversation", privacy: "Avoid sharing private information.", open: "Open this section" },
  ar: { ask: "كيف أساعدك؟", subtitle: "دليل JAMIA AWQAAT", placeholder: "اسأل عن التطبيق…", error: "الذكاء الاصطناعي غير متاح الآن؛ هذا رد من دليل التطبيق.", guide: "مساعدة التطبيق", ai: "الذكاء الاصطناعي متاح", reset: "محادثة جديدة", privacy: "تجنب إرسال معلومات خاصة.", open: "افتح هذا القسم" },
};
const destination: Record<string, HelpTab> = {
  "all-times": "prayers", "specific-time": "prayers", next: "home", qibla: "qibla", azan: "azan",
  notifications: "reminder", method: "settings", settings: "settings",
  "gps-error": "home", location: "home", date: "home", stopwatch: "stopwatch",
};

export function AwqaatAssistant({ lang, context, onNavigate }: {
  lang: Lang;
  context: HelpContext;
  onNavigate: (tab: HelpTab) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [backendEnabled, setBackendEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([{ id: 0, role: "assistant", text: helpGreeting(lang), source: "guide" }]);
  const serial = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const busyRef = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    void fetch("/api/assistant", { cache: "no-store", signal: controller.signal })
      .then(async (response) => response.ok ? response.json() as Promise<{ aiEnabled?: boolean }> : null)
      .then((response) => { if (active.current) setBackendEnabled(response?.aiEnabled === true); })
      .catch(() => { if (active.current) setBackendEnabled(false); });
    return () => { active.current = false; controller.abort(); };
  }, []);

  useEffect(() => {
    if (messages.length === 1 && messages[0]?.id === 0) {
      setMessages([{ id: 0, role: "assistant", text: helpGreeting(lang), source: "guide" }]);
    }
  }, [lang]); // Only update the initial greeting; keep conversation intact.

  useEffect(() => { if (visible && typeof bottom.current?.scrollIntoView === "function") bottom.current.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages, busy, visible]);
  useEffect(() => { if (visible) box.current?.focus(); }, [visible]);

  const reset = () => {
    if (busyRef.current) return;
    serial.current = 0;
    setMessages([{ id: 0, role: "assistant", text: helpGreeting(lang), source: "guide" }]);
    setDraft("");
    box.current?.focus();
  };

  const send = async (raw: string) => {
    const query = raw.trim().slice(0, 500);
    if (!query || busyRef.current) return;
    const id = ++serial.current;
    const previous = messages;
    const language = detectHelpLang(query, lang);
    const local = answerAppQuestion(query, context, lang);
    busyRef.current = true;
    setBusy(true);
    setDraft("");
    setMessages((prev) => [...prev, { id, role: "user", text: query }]);
    let text = local.text;
    let source: "ai" | "guide" = "guide";
    if (backendEnabled) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 18000);
        try {
          const response = await fetch("/api/assistant", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question: query,
              language,
              context,
              history: previous.filter((m) => m.id !== 0).slice(-6).map((m) => ({ role: m.role, text: m.text })),
            }),
            signal: controller.signal,
          });
          if (!response.ok) throw new Error("AI unavailable");
          const data = await response.json() as { answer?: string; source?: string };
          if (!data.answer?.trim()) throw new Error("Empty AI response");
          text = data.answer.trim().slice(0, 3000);
          source = "ai";
        } finally {
          clearTimeout(timer);
        }
      } catch {
        text = local.text;
        // Never claim an AI answer if this is actually the local fallback.
        source = "guide";
      }
    }
    if (active.current) {
      setMessages((prev) => [...prev, { id: ++serial.current, role: "assistant", text, topic: local.topic, source }]);
      setBusy(false);
    }
    busyRef.current = false;
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void send(draft);
  };
  const onKeys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(draft);
    }
  };
  return (
    <div className="awqaat-assistant-root" data-open={visible}>
      {visible && (
        <aside className="awqaat-assistant-panel" role="dialog" aria-modal="false" aria-label="JAMIA AWQAAT assistant">
          <header className="awqaat-assistant-header">
            <div className="awqaat-assistant-monogram" aria-hidden="true"><Sparkles size={19} strokeWidth={1.8} /></div>
            <div className="awqaat-assistant-brand">
              <span className="awqaat-assistant-overline">JAMIA AWQAAT</span>
              <h2>AWQAAT Assistant</h2>
              <p><span className="awqaat-assistant-status-dot" />{backendEnabled ? copy[lang].ai : copy[lang].guide}</p>
            </div>
            <button type="button" className="awqaat-assistant-icon-button" aria-label={copy[lang].reset} title={copy[lang].reset} onClick={reset} disabled={busy}><RotateCcw size={18}/></button>
            <button type="button" className="awqaat-assistant-icon-button" aria-label="Close assistant" onClick={() => setVisible(false)}><X size={19}/></button>
          </header>
          <div className="awqaat-assistant-thread" aria-live="polite" aria-relevant="additions" role="log">
            {messages.length === 1 && (
              <div className="awqaat-assistant-intro">
                <span className="awqaat-assistant-intro-symbol"><MessageCircle size={22}/></span>
                <strong>{copy[lang].ask}</strong>
                <span>{copy[lang].subtitle}</span>
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={"awqaat-assistant-message " + (m.role === "user" ? "from-user" : "from-assistant")}>
                {m.role === "assistant" && <span className="awqaat-assistant-mini-icon" aria-hidden="true"><Bot size={15}/></span>}
                <div className="awqaat-assistant-message-body">
                  <p dir="auto">{m.text}</p>
                  {m.role === "assistant" && m.id !== 0 && (
                    <span className="awqaat-assistant-reply-source">{m.source === "ai" ? "AI" : "App guide"}</span>
                  )}
                  {m.role === "assistant" && m.topic && destination[m.topic] && (
                    <button type="button" className="awqaat-assistant-navigate"
                      onClick={() => { setVisible(false); onNavigate(destination[m.topic!]!); }}>
                      {copy[lang].open}<ArrowUpRight size={13}/>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="awqaat-assistant-message from-assistant"><span className="awqaat-assistant-mini-icon"><Bot size={15}/></span><div className="awqaat-assistant-thinking" role="status"><LoaderCircle size={16} className="animate-spin" /><span>{lang === "ml" ? "പരിശോധിക്കുന്നു…" : lang === "ar" ? "جاري البحث…" : "Looking into it…"}</span></div></div>}
            <div ref={bottom} />
          </div>
          <div className="awqaat-assistant-bottom">
            {messages.length < 4 && <div className="awqaat-assistant-suggestions">{quick[lang].map((q) => (
              <button type="button" key={q.text} onClick={() => void send(q.query)} disabled={busy}>{q.text}</button>
            ))}</div>}
            <form onSubmit={submit} className="awqaat-assistant-compose">
              <textarea ref={box} rows={2} maxLength={500} dir="auto" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeys}
                aria-label={copy[lang].placeholder} placeholder={copy[lang].placeholder} disabled={busy}/>
              <button type="submit" className="awqaat-assistant-send" disabled={!draft.trim() || busy} aria-label="Send message">
                {busy ? <LoaderCircle size={19} className="animate-spin" /> : <Send size={19}/>}
              </button>
            </form>
            <p className="awqaat-assistant-privacy"><Check size={13}/>{copy[lang].privacy}</p>
          </div>
        </aside>
      )}
      <button type="button" className="awqaat-assistant-fab" aria-label={visible ? "Close AWQAAT assistant" : "Open AWQAAT assistant"}
        aria-expanded={visible} onClick={() => setVisible(!visible)}>
        {visible ? <X size={20} /> : <Sparkles size={21} strokeWidth={1.9}/>}
        {!visible && <span>Ask AWQAAT</span>}
      </button>
    </div>
  );
}
