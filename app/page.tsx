"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  categories,
  classifyMessage,
  demoItems,
  itemsFromCsv,
  itemsToCsv,
  makeId,
  priorityReason,
  priorityScore,
  replyTemplates,
  statuses,
  suggestedReply,
  urgencies,
  type Category,
  type HelpdeskItem,
  type Status,
  type Urgency,
} from "@/lib/helpdesk";

/* ── Storage keys ─────────────────────────────────────────── */
const STORAGE_KEY = "formsteinHelpdeskItems";
const THEME_KEY   = "formsteinTheme";

/* ── Types ────────────────────────────────────────────────── */
type TypeChoice = Category | "Auto";

interface JudgeSteps {
  demoLoaded: boolean;
  added:      boolean;
  reviewed:   boolean;
  copied:     boolean;
}

interface Toast {
  id:      string;
  text:    string;
  leaving: boolean;
}

/* ── Static data ──────────────────────────────────────────── */
const sampleByStatus: Record<Status, Omit<HelpdeskItem, "id" | "createdAt" | "status">> = {
  New:          { name: "Noor Fatima", contact: "noor@example.com",  category: "Support", urgency: "High",   message: "The payment page failed today and I need help with my order." },
  "In progress":{ name: "Hamza Ali",   contact: "hamza@example.com", category: "Order",   urgency: "Normal", message: "Please confirm the price and delivery time for a single bed." },
  Waiting:      { name: "Iqra Shah",   contact: "iqra@example.com",  category: "School",  urgency: "Normal", message: "Please share the exam result date for class six." },
  Done:         { name: "Danish Raza", contact: "danish@example.com",category: "General", urgency: "Low",    message: "Thank you. My question about office timing is solved." },
};

const DOT_CLASS: Record<Status, string> = {
  "New": "dot-New", "In progress": "dot-InProgress", "Waiting": "dot-Waiting", "Done": "dot-Done",
};

const CAT_CLASS: Record<Category, string> = {
  School: "catSchool", Order: "catOrder", Support: "catSupport", General: "catGeneral",
};

const URG_CLASS: Record<Urgency, string> = {
  Low: "urgLow", Normal: "urgNormal", High: "urgHigh", Urgent: "urgUrgent",
};

function scoreClass(s: number) { return s >= 70 ? "scoreHigh" : s >= 40 ? "scoreMid" : "scoreLow"; }

/* ── SVG icons (inline, no dependency) ───────────────────── */
function IconSun()     { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>; }
function IconMoon()    { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>; }
function IconSearch()  { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>; }
function IconPlus()    { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>; }
function IconDownload(){ return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>; }
function IconUpload()  { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>; }
function IconX()       { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>; }
function IconCheck()   { return <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>; }
function IconChevron({ open }: { open: boolean }) {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .15s" }}><polyline points="6 9 12 15 18 9"/></svg>;
}
function IconZap()     { return <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>; }
function IconList()    { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function IconTrash()   { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function IconCopy()    { return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>; }
/* stat icons */
function IconClipboard(){ return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>; }
function IconAlert()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>; }
function IconClock()   { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function IconDone()    { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>; }
/* kiro icons */
function IconSpec()    { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>; }
function IconCompass() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>; }
function IconHook()    { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a4 4 0 0 1 4 4c0 5-6 8-6 8"/><path d="M10 14s-4 2-4 6a4 4 0 0 0 8 0c0-4-4-6-4-6z"/></svg>; }

/* ── Helpers ──────────────────────────────────────────────── */
function timeAgo(ts: number): string {
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ── Component ────────────────────────────────────────────── */
export default function Home() {
  /* board state */
  const [items,          setItems]          = useState<HelpdeskItem[]>(() => demoItems());
  const [search,         setSearch]         = useState("");
  const [catFilter,      setCatFilter]      = useState<Category | "All">("All");
  const [activeTab,      setActiveTab]      = useState<Status>("New");
  const [expandedReply,  setExpandedReply]  = useState<string | null>(null);

  /* form state */
  const [formOpen,    setFormOpen]    = useState(false);
  const [tmplOpen,    setTmplOpen]    = useState(false);
  const [name,        setName]        = useState("");
  const [contact,     setContact]     = useState("");
  const [typeChoice,  setTypeChoice]  = useState<TypeChoice>("Auto");
  const [urgency,     setUrgency]     = useState<Urgency>("Normal");
  const [message,     setMessage]     = useState("");

  /* judge */
  const [judgeSteps, setJudgeSteps] = useState<JudgeSteps>(
    { demoLoaded: true, added: false, reviewed: true, copied: false }
  );

  /* toasts */
  const [toasts, setToasts] = useState<Toast[]>([]);

  /* theme */
  const [darkMode, setDarkMode] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  /* ── Esc closes any open drawer ── */
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (formOpen) setFormOpen(false);
      if (tmplOpen) setTmplOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [formOpen, tmplOpen]);

  /* ── Theme ── */
  useEffect(() => {
    if (window.localStorage.getItem(THEME_KEY) === "dark") setDarkMode(true);
  }, []);
  useEffect(() => {
    document.documentElement.dataset["theme"] = darkMode ? "dark" : "light";
    window.localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
  }, [darkMode]);

  /* ── Board persistence ── */
  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as HelpdeskItem[];
      setItems(parsed);
      setJudgeSteps(p => ({ ...p, demoLoaded: parsed.length > 0, reviewed: parsed.length > 0 }));
    } catch { /* keep defaults */ }
  }, []);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  /* ── Toast helper ── */
  const toast = useCallback((text: string) => {
    const id = makeId();
    setToasts(t => [...t, { id, text, leaving: false }]);
    setTimeout(() => {
      setToasts(t => t.map(x => x.id === id ? { ...x, leaving: true } : x));
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 200);
    }, 2600);
  }, []);

  /* ── Visible items ── */
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter(i => catFilter === "All" || i.category === catFilter)
      .filter(i => !q || [i.name, i.contact, i.category, i.message, i.status].join(" ").toLowerCase().includes(q))
      .sort((a, b) => priorityScore(b) - priorityScore(a));
  }, [items, search, catFilter]);

  /* ── Stats ── */
  const stats = useMemo(() => ({
    total:   items.length,
    high:    items.filter(i => priorityScore(i) >= 70 && i.status !== "Done").length,
    waiting: items.filter(i => i.status === "Waiting").length,
    done:    items.filter(i => i.status === "Done").length,
  }), [items]);

  /* ── Judge helpers ── */
  function mark(step: keyof JudgeSteps) {
    setJudgeSteps(p => ({ ...p, [step]: true }));
  }

  /* ── Board actions ── */
  function loadDemo() {
    setItems(demoItems());
    setJudgeSteps({ demoLoaded: true, added: false, reviewed: true, copied: false });
    toast("Demo data loaded — 6 requests across the board.");
  }

  function clearBoard() {
    if (!window.confirm("Clear the whole board? This removes saved requests from this browser.")) return;
    setItems([]);
    setJudgeSteps({ demoLoaded: false, added: false, reviewed: false, copied: false });
    toast("Board cleared.");
  }

  function moveItem(id: string, status: Status) {
    setItems(c => c.map(i => i.id === id ? { ...i, status } : i));
    mark("reviewed");
  }

  function addSample(status: Status) {
    const s = sampleByStatus[status];
    setItems(c => [{ ...s, id: makeId(), status, createdAt: Date.now() }, ...c]);
    mark("added"); mark("reviewed");
    toast(`Sample added to ${status}.`);
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      mark("copied");
      toast(`${label} copied.`);
    } catch {
      toast("Copy blocked — select and copy manually.");
    }
  }

  /* ── Form submit ── */
  function submitForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (!name.trim() || !contact.trim() || !cleanMsg) {
      toast("Fill in name, contact, and message.");
      return;
    }
    const item: HelpdeskItem = {
      id: makeId(),
      name: name.trim(),
      contact: contact.trim(),
      category: classifyMessage(cleanMsg, typeChoice),
      urgency,
      message: cleanMsg,
      status: "New",
      createdAt: Date.now(),
    };
    setItems(c => [item, ...c]);
    setName(""); setContact(""); setMessage("");
    setTypeChoice("Auto"); setUrgency("Normal");
    mark("added"); mark("reviewed");
    setActiveTab("New");
    setFormOpen(false);
    toast("Request saved to the board.");
  }

  /* ── CSV ── */
  function exportCsv() {
    const blob = new Blob([itemsToCsv(visible)], { type: "text/csv;charset=utf-8" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "formstein-helpdesk.csv"; a.click();
    URL.revokeObjectURL(url);
    toast(`${visible.length} rows exported.`);
  }

  async function importCsv(file: File) {
    const text     = await file.text();
    const imported = itemsFromCsv(text);
    if (!imported.length) { toast("No rows found in that file."); return; }
    setItems(c => [...imported, ...c]);
    mark("added"); mark("reviewed");
    toast(`${imported.length} requests imported.`);
  }

  /* ── Judge checklist ── */
  const judgeChecklist = [
    { done: judgeSteps.demoLoaded, text: "Load demo data"         },
    { done: judgeSteps.added,      text: "Add a request"          },
    { done: judgeSteps.reviewed,   text: "See category & priority"},
    { done: judgeSteps.copied,     text: "Copy a suggested reply" },
  ];

  /* ── Card ── */
  function Card({ item }: { item: HelpdeskItem }) {
    const score  = priorityScore(item);
    const reply  = suggestedReply(item);
    const reason = priorityReason(item);
    const open   = expandedReply === item.id;

    return (
      <article className="card">
        <div className="cardTop">
          <span className="cardName">{item.name}</span>
          <span className={`score ${scoreClass(score)}`}>{score}</span>
        </div>
        <div className="badgeRow">
          <span className={`badge ${CAT_CLASS[item.category]}`}>{item.category}</span>
          <span className={`badge ${URG_CLASS[item.urgency]}`}>{item.urgency}</span>
          <span className="timeLabel">{timeAgo(item.createdAt)}</span>
        </div>
        <p className="cardMsgLine">{item.message}</p>
        <p className="reasonTag">
          <IconZap />{reason}
        </p>
        <button
          className="replyToggle"
          onClick={() => setExpandedReply(open ? null : item.id)}
          aria-expanded={open}
        >
          <IconChevron open={open} />
          {open ? "Hide reply" : "Show reply"}
        </button>
        {open && <p className="replyBlock">{reply}</p>}
        <div className="cardActions">
          <button className="primary" onClick={() => void copyText(reply, "Suggested reply")}>
            <IconCopy /> Copy reply
          </button>
          <select
            className="moveSelect"
            value={item.status}
            aria-label="Move to column"
            onChange={e => moveItem(item.id, e.target.value as Status)}
          >
            {statuses.map(s => (
              <option key={s} value={s}>{s === item.status ? `In: ${s}` : `Move to: ${s}`}</option>
            ))}
          </select>
        </div>
      </article>
    );
  }

  /* ── Render ── */
  return (
    <>
      {/* Toasts */}
      <div className="toastWrap" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast${t.leaving ? " leaving" : ""}`}>
            <IconCheck /> {t.text}
          </div>
        ))}
      </div>

      {/* New request drawer */}
      {formOpen && (
        <div
          className="modalOverlay"
          role="dialog"
          aria-modal="true"
          aria-label="New request"
          onClick={e => { if (e.target === e.currentTarget) setFormOpen(false); }}
        >
          <div className="drawer">
            <div className="drawerHeader">
              <span className="drawerTitle">New request</span>
              <button className="drawerClose" onClick={() => setFormOpen(false)} aria-label="Close">
                <IconX />
              </button>
            </div>
            <form onSubmit={submitForm}>
              <label>
                Name
                <input value={name}    onChange={e => setName(e.target.value)}    placeholder="Full name" autoFocus />
              </label>
              <label>
                Contact
                <input value={contact} onChange={e => setContact(e.target.value)} placeholder="Email or phone" />
              </label>
              <label>
                Request type
                <select value={typeChoice} onChange={e => setTypeChoice(e.target.value as TypeChoice)}>
                  <option value="Auto">Auto classify</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label>
                Urgency
                <select value={urgency} onChange={e => setUrgency(e.target.value as Urgency)}>
                  {urgencies.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </label>
              <label>
                Message
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Describe the request in plain words"
                  rows={5}
                />
              </label>
              <button type="submit" className="primary" style={{ width: "100%", minHeight: 44, marginBottom: ".75rem" }}>
                Save request
              </button>
              <button
                type="button"
                className="ghost dangerGhost"
                style={{ width: "100%", marginBottom: ".75rem" }}
                onClick={() => { setFormOpen(false); clearBoard(); }}
              >
                <IconTrash /> Clear board
              </button>
              <p style={{ color: "var(--text-muted)", fontSize: ".72rem", lineHeight: 1.5 }}>
                CSV import accepts: name, contact, category, urgency, message, status.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Reply templates drawer */}
      {tmplOpen && (
        <div
          className="modalOverlay"
          role="dialog"
          aria-modal="true"
          aria-label="Reply templates"
          onClick={e => { if (e.target === e.currentTarget) setTmplOpen(false); }}
        >
          <div className="drawer">
            <div className="drawerHeader">
              <span className="drawerTitle">Reply templates</span>
              <button className="drawerClose" onClick={() => setTmplOpen(false)} aria-label="Close">
                <IconX />
              </button>
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: ".8rem", marginBottom: "1rem" }}>
              Copy a template and paste it into your reply channel.
            </p>
            {categories.map(cat => (
              <div className="tmplCard" key={cat}>
                <h4>{cat}</h4>
                <p>{replyTemplates[cat]}</p>
                <button
                  className="ghostSm"
                  onClick={() => void copyText(replyTemplates[cat], `${cat} template`)}
                >
                  <IconCopy /> Copy
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <main className="page">
        {/* ── Topbar ── */}
        <nav className="topbar">
          <div className="topbarBrand">
            <span className="topbarLogo">F</span>
            <span className="topbarName">Formstein <span>Helpdesk</span></span>
          </div>
          <div className="topbarRight">
            <button
              className="themeToggle"
              onClick={() => setDarkMode(d => !d)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {darkMode ? <><IconSun /> Light</> : <><IconMoon /> Dark</>}
            </button>
          </div>
        </nav>

        {/* ── Hero ── */}
        <section className="hero" aria-label="Hero">
          <div className="heroInner">
            <div>
              <p className="heroEyebrow">Formstein Helpdesk</p>
              <h1 className="heroHeadline">
                One board for every<br />
                <em>request your team receives.</em>
              </h1>
              <p className="heroSub">
                School notes, shop orders, and support messages — classified, scored, and ready to reply.
              </p>
              <div className="heroActions">
                <button className="primaryLarge" onClick={loadDemo}>Try demo data</button>
                <button className="ghost"        onClick={() => setFormOpen(true)}>
                  <IconPlus /> New request
                </button>
                <button className="ghost"        onClick={exportCsv}>
                  <IconDownload /> Export CSV
                </button>
                <button className="ghost"        onClick={() => fileRef.current?.click()}>
                  <IconUpload /> Import CSV
                </button>
                <input
                  ref={fileRef}
                  className="hiddenInput"
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Import CSV file"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) void importCsv(f);
                    e.target.value = "";
                  }}
                />
              </div>
              <p className="heroNote">No login needed · Data saved in this browser</p>

              <div className="howItWorks" aria-label="How it works">
                <div className="howStep">
                  <span className="howNum">1</span>
                  <div><strong>Add a request</strong><p>Fill in name, contact, urgency, and message.</p></div>
                </div>
                <div className="howStep">
                  <span className="howNum">2</span>
                  <div><strong>Auto-classified</strong><p>Category, priority score, and reason set instantly.</p></div>
                </div>
                <div className="howStep">
                  <span className="howNum">3</span>
                  <div><strong>Reply and move</strong><p>Copy the suggested reply, then move the card forward.</p></div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="statsGrid" aria-label="Board summary">
              <div className="statCard">
                <span className="statIcon"><IconClipboard /></span>
                <strong>{stats.total}</strong>
                <span>Total</span>
              </div>
              <div className="statCard">
                <span className="statIcon"><IconAlert /></span>
                <strong>{stats.high}</strong>
                <span>High priority</span>
              </div>
              <div className="statCard">
                <span className="statIcon"><IconClock /></span>
                <strong>{stats.waiting}</strong>
                <span>Waiting</span>
              </div>
              <div className="statCard">
                <span className="statIcon"><IconDone /></span>
                <strong>{stats.done}</strong>
                <span>Done</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Judge panel ── */}
        <section className="judgePanel" aria-label="Judge mode">
          <div>
            <p className="sectionLabel">Judge mode</p>
            <h2>Test the full flow in three minutes.</h2>
            <p>Load demo data, add one request, check the priority reason, then copy a suggested reply.</p>
          </div>
          <ol className="checklist">
            {judgeChecklist.map(step => (
              <li key={step.text} className={step.done ? "doneStep" : ""}>
                <span className="checkIcon" aria-hidden="true">{step.done && <IconCheck />}</span>
                {step.text}
              </li>
            ))}
          </ol>
          <button className="primary" onClick={loadDemo}>Start judge mode</button>
        </section>

        {/* ── Toolbar ── */}
        <div className="toolbar">
          <div className="searchWrap">
            <span className="searchIcon"><IconSearch /></span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, message, status…"
              aria-label="Search requests"
            />
          </div>
          <div className="filterSelect">
            <select
              value={catFilter}
              onChange={e => setCatFilter(e.target.value as Category | "All")}
              aria-label="Filter by category"
            >
              <option value="All">All categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button className="toolbarBtn" onClick={() => setFormOpen(true)}>
            <IconPlus /> New request
          </button>
          <button className="toolbarBtn" onClick={() => setTmplOpen(true)}>
            <IconList /> Reply templates
          </button>
        </div>

        {/* ── Mobile column tabs ── */}
        <div className="mobileTabs" role="tablist" aria-label="Board columns">
          {statuses.map(s => {
            const count = visible.filter(i => i.status === s).length;
            return (
              <button
                key={s}
                role="tab"
                aria-selected={activeTab === s}
                className={`mobileTab${activeTab === s ? " active" : ""}`}
                onClick={() => setActiveTab(s)}
              >
                <span className={`columnDot ${DOT_CLASS[s]}`} style={{ display: "inline-block", flexShrink: 0 }} />
                {s}
                {count > 0 && <span style={{ opacity: .7 }}>{count}</span>}
              </button>
            );
          })}
        </div>

        {/* ── Board ── */}
        <div className="board" aria-label="Helpdesk board">
          {statuses.map(status => {
            const colItems = visible.filter(i => i.status === status);
            return (
              <section
                key={status}
                className={`column${activeTab !== status ? " mobileHidden" : " mobileActive"}`}
                aria-label={`${status} column`}
              >
                <div className="columnHeader">
                  <span className={`columnDot ${DOT_CLASS[status]}`} aria-hidden="true" />
                  <span className="columnTitle">{status}</span>
                  <span className="columnCount">{colItems.length}</span>
                </div>
                {colItems.length === 0 && (
                  <div className="emptyState">
                    <p>Nothing here yet.</p>
                    <button className="ghostSm" onClick={() => addSample(status)}>
                      <IconPlus /> Add sample
                    </button>
                  </div>
                )}
                {colItems.map(item => <Card key={item.id} item={item} />)}
              </section>
            );
          })}
        </div>

        {/* ── Built with Kiro ── */}
        <section className="kiroSection" aria-label="Built with Kiro">
          <p className="sectionLabel" style={{ marginTop: "1.5rem" }}>Built with Kiro</p>
          <div className="kiroGrid">
            <article className="kiroCard">
              <span className="kiroCardIcon"><IconSpec /></span>
              <h3>Specs</h3>
              <p>Three spec files in <code>.kiro/specs/</code> drive the work: requirements, design, and tasks. Each feature — intake, classification, priority scoring, board, CSV, judge mode — has a task.</p>
            </article>
            <article className="kiroCard">
              <span className="kiroCardIcon"><IconCompass /></span>
              <h3>Steering</h3>
              <p>Three steering files in <code>.kiro/steering/</code> keep the build on track: product.md (keep it calm and practical), tech.md (TypeScript, no paid services, build must pass), structure.md (what goes in app/ versus lib/).</p>
            </article>
            <article className="kiroCard">
              <span className="kiroCardIcon"><IconHook /></span>
              <h3>Hooks</h3>
              <p>Two active agent hooks: <code>typecheck-on-logic-save.json</code> fires when page.tsx or helpdesk.ts is saved and reminds the builder to run typecheck. <code>spec-tasks-sync-check.json</code> fires when a spec file is saved and checks tasks.md stays in sync.</p>
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
