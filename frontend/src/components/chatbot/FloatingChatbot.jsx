import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { chatbotService } from '../../services/chatbotService';

export default function FloatingChatbot() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState({ checked: false, available: false });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am the BidyutVaani AI Assistant. Ask me how to submit or track a complaint, understand statuses, or follow electricity safety procedures.',
      safety_alert: false,
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (!open || status.checked) return;
    chatbotService
      .getStatus()
      .then((res) => setStatus({ checked: true, available: Boolean(res.available) }))
      .catch(() => setStatus({ checked: true, available: false }));
  }, [open, status.checked]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const history = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setSending(true);

    try {
      const res = await chatbotService.sendMessage(text, history);
      setStatus({ checked: true, available: Boolean(res.available) });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          safety_alert: Boolean(res.safety_alert),
          provider: res.provider,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Unable to reach the BidyutVaani AI service right now. Please try again in a moment. For electrical emergencies, keep a safe distance and dial 1912.',
          safety_alert: false,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="BidyutVaani AI Assistant"
          className="flex h-[430px] w-[calc(100vw-2.5rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated transition-all"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-electric-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">BidyutVaani AI Assistant</p>
                {status.checked && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-navy-200">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        status.available ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    {status.available ? 'Online · Gemini AI' : 'Fallback Mode (No API Key)'}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-navy-200 transition-colors hover:bg-navy-800 hover:text-white"
              aria-label="Close AI Assistant"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-3.5 py-3.5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm whitespace-pre-line ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-electric-600 text-white'
                      : m.safety_alert
                      ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-900'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-navy-900'
                  }`}
                >
                  {m.safety_alert && (
                    <div className="mb-1 flex items-center gap-1 font-semibold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> Safety Alert
                    </div>
                  )}
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-electric-600" />
                  Thinking…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about complaints or safety…"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-navy-900 placeholder-slate-400 focus:border-electric-500 focus:outline-none focus:ring-2 focus:ring-electric-500/20"
              maxLength={1000}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-electric-600 text-white transition-colors hover:bg-electric-700 disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Circular Floating Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close BidyutVaani AI Assistant' : 'Open BidyutVaani AI Assistant'}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-white shadow-elevated ring-2 ring-white transition-transform hover:scale-105 hover:bg-electric-600 focus:outline-none focus:ring-2 focus:ring-electric-500 focus:ring-offset-2"
      >
        {open ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
      </button>
    </div>
  );
}
