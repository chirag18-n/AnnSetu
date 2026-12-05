import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, Trash2, X } from 'lucide-react';

const DEFAULT_QUICK_ACTIONS = [
  { label: 'Donate Food', value: 'How can I donate food?' },
  { label: 'Find NGOs', value: 'How can NGOs claim food?' },
  { label: 'Become a Volunteer', value: 'How can I volunteer?' },
  { label: 'Explore Map', value: 'How does the map work?' },
];

const FAQ_ENTRIES = [
  {
    keywords: ['what is annsetu', 'about annsetu', 'annsetu', 'what do you do'],
    question: 'What is AnnSetu?',
    answer:
      'AnnSetu connects food donors, NGOs and volunteers to redistribute surplus edible food to communities that need it.',
  },
  {
    keywords: ['donate food', 'how can i donate', 'donation', 'create donation'],
    question: 'How can I donate food?',
    answer:
      'Register as a donor and create a food donation listing with food quantity, expiry and pickup details.',
  },
  {
    keywords: ['who can donate', 'donor', 'restaurants', 'hotels', 'wedding'],
    question: 'Who can donate?',
    answer:
      'Restaurants, hotels, wedding organizers, event organizers and individuals can donate surplus edible food.',
  },
  {
    keywords: ['ngo claim', 'claim food', 'how can ngos', 'ngo'],
    question: 'How can NGOs claim food?',
    answer:
      'NGOs can browse available donations and claim suitable food before its pickup deadline.',
  },
  {
    keywords: ['no ngo', 'not claimed', 'alternative', 'community distribution', 'no one needs'],
    question: 'What if no NGO needs the food?',
    answer:
      'AnnSetu suggests nearby community distribution areas. An authorized coordinator must approve the alternative route.',
  },
  {
    keywords: ['volunteer', 'pickup', 'how can i volunteer'],
    question: 'How can I volunteer?',
    answer: 'Register as a volunteer and accept available pickup assignments.',
  },
  {
    keywords: ['map', 'how does the map work', 'location'],
    question: 'How does the map work?',
    answer:
      'It shows registered NGOs, community distribution zones and food pickup locations so teams can coordinate redistribution.',
  },
  {
    keywords: ['track', 'my donations', 'status'],
    question: 'How do I track donations?',
    answer: 'Login as a donor and view My Donations to track your listings and their status.',
  },
  {
    keywords: ['free', 'cost', 'price', 'fee'],
    question: 'Is AnnSetu free?',
    answer:
      'AnnSetu is built as a community-driven mission to reduce food waste and support people in need. For any program-specific costs or partnership terms, check with the AnnSetu team.',
  },
  {
    keywords: ['reduce food waste', 'food waste', 'impact'],
    question: 'How does AnnSetu reduce food waste?',
    answer:
      'It connects surplus edible food with organizations and communities able to receive it, helping good food reach people instead of being wasted.',
  },
];

const WELCOME_MESSAGE =
  "Hi! I'm Robin, AnnSetu's help assistant. Ask me how donations, NGOs, volunteers, or the map work.";

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getAnswer(input) {
  const q = normalize(input);
  if (!q) return null;

  let best = { score: 0, answer: null };
  for (const entry of FAQ_ENTRIES) {
    let score = 0;
    for (const keyword of entry.keywords) {
      const k = normalize(keyword);
      if (!k) continue;
      if (q === k) score += 8;
      else if (q.includes(k) || k.includes(q)) score += 4;
      else {
        const words = k.split(' ').filter((w) => w.length > 2);
        const hits = words.filter((w) => q.includes(w)).length;
        if (hits > 0) score += hits;
      }
    }
    if (score > best.score) best = { score, answer: entry.answer };
  }

  if (best.score >= 2) return best.answer;

  return "I can help with AnnSetu basics like donating food, NGO claims, volunteering, the map, and tracking donations. Try one of the quick questions below, or rephrase your question.";
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'rounded-br-md bg-[#164B35] text-white'
            : 'rounded-bl-md border border-[#164B35]/10 bg-[#F5F1E6] text-[#14261D]'
        }`}
      >
        {message.text}
      </div>
    </div>
  );
}

/**
 * AskRobin - independent FAQ chatbot for AnnSetu.
 *
 * Props (all optional):
 * - title: header title
 * - subtitle: header subtitle
 * - quickActions: [{label, value, href?}] quick question/action buttons
 * - onNavigate: (action) => void, called when an action with href/route is clicked
 * - initialOpen: boolean
 * - className: extra classes for the floating container
 */
export default function AskRobin({
  title = 'Ask Robin',
  subtitle = 'AnnSetu help assistant',
  quickActions = DEFAULT_QUICK_ACTIONS,
  onNavigate,
  initialOpen = false,
  className = '',
}) {
  const [open, setOpen] = useState(initialOpen);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [
    { id: 'welcome', role: 'assistant', text: WELCOME_MESSAGE },
  ]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const canSend = input.trim().length > 0;

  const sendText = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const answer = getAnswer(trimmed);
    const botMsg = { id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, role: 'assistant', text: answer };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;
    sendText(input);
  };

  const handleQuickAction = (action) => {
    // If caller provided a navigation handler and action has an href/route, let them handle it.
    if (onNavigate && (action.href || action.route)) {
      onNavigate(action);
    }
    // Always also answer the question so the chat remains useful.
    const question = action.value || action.label;
    sendText(question);
  };

  const clearChat = () => {
    setMessages([{ id: 'welcome', role: 'assistant', text: WELCOME_MESSAGE }]);
    setInput('');
    inputRef.current?.focus();
  };

  const suggestedQuestions = useMemo(
    () => FAQ_ENTRIES.slice(0, 4).map((e) => e.question),
    []
  );

  return (
    <div className={`fixed bottom-5 right-5 z-50 ${className}`}>
      {open && (
        <div
          className="mb-4 flex h-[min(560px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-[#164B35]/15 bg-white shadow-2xl"
          role="dialog"
          aria-label="Ask Robin chat"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-[#164B35] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9A23B] text-[#164B35]">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">{title}</p>
                <p className="text-[11px] text-[#F5F1E6]/80">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
                aria-label="Clear chat"
                title="Clear chat"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-white px-4 py-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </div>

          {/* Quick actions */}
          <div className="border-t border-[#164B35]/10 bg-[#F5F1E6]/70 px-3 py-3">
            <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#164B35]/70">
              Quick actions
            </p>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => handleQuickAction(action)}
                  className="rounded-full border border-[#164B35]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#164B35] transition hover:border-[#E9A23B] hover:bg-[#E9A23B]/10"
                >
                  {action.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendText(q)}
                  className="rounded-full bg-[#164B35]/5 px-2.5 py-1 text-[11px] font-medium text-[#164B35]/80 transition hover:bg-[#164B35]/10"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-[#164B35]/10 bg-white p-3">
            <div className="flex items-center gap-2">
              <label htmlFor="ask-robin-input" className="sr-only">
                Ask a question
              </label>
              <input
                id="ask-robin-input"
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about donations, NGOs, map..."
                className="min-w-0 flex-1 rounded-xl border border-[#164B35]/20 bg-[#F5F1E6]/40 px-3 py-2.5 text-sm text-[#14261D] placeholder:text-stone-400 outline-none transition focus:border-[#164B35] focus:ring-2 focus:ring-[#E9A23B]/30"
                maxLength={300}
              />
              <button
                type="submit"
                disabled={!canSend}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9A23B] text-[#164B35] transition hover:bg-[#f0b45a] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 px-1 text-[10px] text-stone-500">
              Robin gives general AnnSetu guidance and does not perform account actions.
            </p>
          </form>
        </div>
      )}

      {/* Floating toggle button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#164B35] text-white shadow-lg shadow-[#164B35]/25 transition hover:scale-[1.03] hover:bg-[#1d5f43] focus:outline-none focus:ring-4 focus:ring-[#E9A23B]/30"
        aria-label={open ? 'Close Ask Robin' : 'Open Ask Robin chat'}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
