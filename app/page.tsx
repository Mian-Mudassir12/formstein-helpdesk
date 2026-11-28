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
  type Urgency
} from "@/lib/helpdesk";

const storageKey = "formsteinHelpdeskItems";
const themeKey   = "formsteinTheme";

type TypeChoice = Category | "Auto";

interface JudgeSteps {
  demoLoaded: boolean;
  added:      boolean;
  reviewed:   boolean;
  copied:     boolean;
}

interface Toast {
  id:   string;
  text: string;
  icon: string;
  leaving: boolean;
}

const sampleByStatus: Record<Status, Omit<HelpdeskItem, "id" | "createdAt" | "status">> = {
  New: {
    name: "Noor Fatima", contact: "noor@example.com", category: "Support", urgency: "High",
    message: "The payment page failed today and I need help with my order."
  },
  "In progress": {
    name: "Hamza Ali", contact: "hamza@example.com", category: "Order", urgency: "Normal",
    message: "Please confirm the price and delivery time for a single bed."
  },
  Waiting: {
    name: "Iqra Shah", contact: "iqra@example.com", category: "School", urgency: "Normal",
    message: "Please share the exam result date for class six."
  },
  Done: {
    name: "Danish Raza", contact: "danish@example.com", category: "General", urgency: "Low",
    message: "Thank you. My question about office timing is solved."
  }
};

const statusDotClass: Record<Status, string> = {
  "New":         "dot-New",
  "In progress": "dot-InProgress",
  "Waiting":     "dot-Waiting",
  "Done":        "dot-Done"
};

const catClass: Record<Category, string> = {
  School:  "catSchool",
  Order:   "catOrder",
  Support: "catSupport",
  General: "catGeneral"
};

const urgClass: Record<Urgency, string> = {
  Low:    "urgLow",
  Normal: "urgNormal",
  High:   "urgHigh",
  Urgent: "urgUrgent"
};

const catEmoji: Record<Category, string> = {
  School:  "🎓",
  Order:   "📦",
  Support: "🛠",
  General: "💬"
};

function scoreColorClass(score: number): string {
  if (score >= 70) return "scoreHigh";
  if (score >= 40) return "scoreMid";
  return "scoreLow";
}

export default function Home() {
  const [items,         setItems]         = useState<HelpdeskItem[]>(() => demoItems());
  const [name,          setName]          = useState("");
  const [contact,       setContact]       = useState("");
  const [typeChoice,    setTypeChoice]    = useState<TypeChoice>("Auto");
  const [urgency,       setUrgency]       = useState<Urgency>("Normal");
  const [message,       setMessage]       = useState("");
  const [search,        setSearch]        = useState("");
  const [categoryFilter,setCategoryFilter]= useState<Category | "All">("All");
  const [judgeSteps,    setJudgeSteps]    = useState<JudgeSteps>(
    { demoLoaded: true, added: false, reviewed: true, copied: false }
  );
  const [toasts,        setToasts]        = useState<Toast[]>([]);
  const [darkMode,      setDarkMode]      = useState(false);
  const [activeTab,     setActiveTab]     = useState<Status>("New");
  const fileRef = useRef<HTMLInputElement | null>(null);

  /* ── Persist theme ── */
  useEffect(() => {
    const saved = window.localStorage.getItem(themeKey);
    if (saved === "dark") setDarkMode(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset["theme"] = darkMode ? "dark" : "light";
    window.localStorage.setItem(themeKey, darkMode ? "dark" : "light");
  }, [darkMode]);

  /* ── Persist board ── */
  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as HelpdeskItem[];
        setItems(parsed);
        setJudgeSteps(c => ({ ...c, demoLoaded: parsed.length > 0, reviewed: parsed.length > 0 }));
      } catch { setItems(demoItems()); }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  /* ── Toast ── */
  const toast = useCallback((text: string, icon = "✓") => {
    const id = makeId();
    setToasts(t => [...t, { id, text, icon, leaving: false }]);
    setTimeout(() => {
      setToasts(t => t.map(x => x.id === id ? { ...x, leaving: true } : x));
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 220);
    }, 2800);
  }, []);

  /* ── Visible items ── */
  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter(i => categoryFilter === "All" || i.category === categoryFilter)
      .filter(i => {
        if (!q) return true;
        return [i.name, i.contact, i.category, i.message, i.status].join(" ").toLowerCase().includes(q);
      })
      .sort((a, b) => priorityScore(b) - priorityScore(a));
  }, [items, search, categoryFilter]);

  /* ── Stats ── */
  const stats = useMemo(() => ({
    total:   items.length,
    high:    items.filter(i => priorityScore(i) >= 70 && i.status !== "Done").length,
    waiting: items.filter(i => i.status === "Waiting").length,
    done:    items.filter(i => i.status === "Done").length
  }), [items]);

  function markJudge(step: keyof JudgeSteps) {
    setJudgeSteps(c => ({ ...c, [step]: true }));
  }

  /* ── Add item ── */
  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (!name.trim() || !contact.trim() || !cleanMsg) {
      toast("Please fill in name, contact, and message.", "⚠");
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
      createdAt: Date.now()
    };
    setItems(c => [item, ...c]);
    setName(""); setContact(""); setMessage("");
    setTypeChoice("Auto"); setUrgency("Normal");
    markJudge("added"); markJudge("reviewed");
    setActiveTab("New");
    toast("Request saved to the board.", "📋");
  }

  function addSample(status: Status) {
    const s = sampleByStatus[status];
    setItems(c => [{ ...s, id: makeId(), status, createdAt: Date.now() }, ...c]);
    markJudge("added"); markJudge("reviewed");
    toast(`Sample added to ${status}.`, "✚");
  }

  function loadDemo() {
    setItems(demoItems());
    setJudgeSteps({ demoLoaded: true, added: false, reviewed: true, copied: false });
    toast("Demo data loaded — 6 requests across the board.", "🎉");
  }

  function clearBoard() {
    if (!window.confirm("Clear the whole board? This removes saved requests from this browser.")) return;
    setItems([]);
    setJudgeSteps({ demoLoaded: false, added: false, reviewed: false, copied: false });
    toast("Board cleared.", "🗑");
  }

  function moveItem(id: string, status: Status) {
    setItems(c => c.map(i => i.id === id ? { ...i, status } : i));
    markJudge("reviewed");
  }

  function nextStatus(s: Status): Status {
    if (s === "New")        return "In progress";
    if (s === "In progress")return "Done";
    if (s === "Waiting")    return "In progress";
    return "Done";
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      markJudge("copied");
      toast(`${label} copied to clipboard.`, "📋");
    } catch {
      toast("Copy blocked — select and copy manually.", "⚠");
    }
  }

  function exportCsv() {
    const blob = new Blob([itemsToCsv(visibleItems)], { type: "text/csv;charset=utf-8" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "formstein-helpdesk.csv"; a.click();
    URL.revokeObjectURL(url);
    toast(`${visibleItems.length} rows exported.`, "📄");
  }

  async function importCsv(file: File) {
    const text     = await file.text();
    const imported = itemsFromCsv(text);
    if (imported.length === 0) { toast("No rows found in that file.", "⚠"); return; }
    setItems(c => [...imported, ...c]);
    markJudge("added"); markJudge("reviewed");
    toast(`${imported.length} requests imported.`, "📥");
  }

  function createdLabel(createdAt: number): string {
    const mins = Math.max(0, Math.floor((Date.now() - createdAt) / 60000));
    if (mins < 1)   return "Just now";
    if (mins < 60)  return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)   return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  const judgeChecklist = [
    { done: judgeSteps.demoLoaded, text: "Load demo data"           },
    { done: judgeSteps.added,      text: "Add a request"            },
    { done: judgeSteps.reviewed,   text: "See category & priority"  },
    { done: judgeSteps.copied,     text: "Copy a suggested reply"   }
  ];

  /* ── Card renderer ── */
  function renderCard(item: HelpdeskItem) {
    const score = priorityScore(item);
    const reply = suggestedReply(item);
    return (
      <article className="card" key={item.id}>
        <div className="cardTop">
          <span className="cardName">{item.name}</span>
          <span className={`score ${scoreColorClass(score)}`}>{score}</span>
        </div>
        <div className="badgeRow">
          <span className={`badge ${catClass[item.category]}`}>
            {catEmoji[item.category]} {item.category}
          </span>
          <span className={`badge ${urgClass[item.urgency]}`}>{item.urgency}</span>
          <span className="timeLabel">{createdLabel(item.createdAt)}</span>
        </div>
        <p className="cardContact">{item.contact}</p>
        <p className="cardMessage">{item.message}</p>
        <p className="reasonTag">⚡ {priorityReason(item)}</p>
        <p className="replyBlock">{reply}</p>
        <div className="cardActions">
          <button className="primary" onClick={() => void copyText(reply, "Reply")}>Copy reply</button>
          <button className="ghost"   onClick={() => moveItem(item.id, nextStatus(item.status))}>Move →</button>
          <button className="ghost"   onClick={() => moveItem(item.id, "Waiting")}>Wait</button>
          <button className="ghost"   onClick={() => moveItem(item.id, "Done")}>Done</button>
        </div>
      </article>
    );
  }

  return (
    <>
      {/* ── Toasts ── */}
      <div className="toastWrap" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast${t.leaving ? " leaving" : ""}`}>
            <span className="toastIcon">{t.icon}</span>
            {t.text}
          </div>
        ))}
      </div>

      <main className="page">
        {/* ── Topbar ── */}
        <nav className="topbar">
          <div className="topbarBrand">
            <span className="topbarLogo" aria-hidden="true">F</span>
            <span className="topbarName">Formstein <span>Helpdesk</span></span>
          </div>
          <div className="topbarRight">
            <button
              className="themeToggle"
              onClick={() => setDarkMode(d => !d)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {darkMode ? "☀ Light" : "☾ Dark"}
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
                School notes, shop orders, and support messages — classified, scored, and ready to reply in seconds.
              </p>
              <div className="heroActions">
                <button className="primaryLarge" onClick={loadDemo}>🎉 Try demo data</button>
                <button className="ghost"        onClick={exportCsv}>↓ Export CSV</button>
                <button className="ghost"        onClick={() => fileRef.current?.click()}>↑ Import CSV</button>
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

              {/* How it works */}
              <div className="howItWorks" aria-label="How it works">
                <div className="howStep">
                  <span className="howNum">1</span>
                  <div>
                    <strong>Add a request</strong>
                    <p>Fill in name, contact, urgency, and message.</p>
                  </div>
                </div>
                <div className="howStep">
                  <span className="howNum">2</span>
                  <div>
                    <strong>Auto-classified</strong>
                    <p>Category, priority score, and reason set instantly.</p>
                  </div>
                </div>
                <div className="howStep">
                  <span className="howNum">3</span>
                  <div>
                    <strong>Reply and move</strong>
                    <p>Copy the suggested reply, then move the card forward.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="statsGrid" aria-label="Board summary">
              <div className="statCard">
                <div className="statIcon">📋</div>
                <strong>{stats.total}</strong>
                <span>Total</span>
              </div>
              <div className="statCard">
                <div className="statIcon">🔴</div>
                <strong>{stats.high}</strong>
                <span>High priority</span>
              </div>
              <div className="statCard">
                <div className="statIcon">⏳</div>
                <strong>{stats.waiting}</strong>
                <span>Waiting</span>
              </div>
              <div className="statCard">
                <div className="statIcon">✅</div>
                <strong>{stats.done}</strong>
                <span>Done</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Judge panel ── */}
        <section className="judgePanel" aria-label="Judge mode">
          <div>
            <p className="judgeSectionLabel">Judge mode</p>
            <h2>Test the full flow in three minutes.</h2>
            <p>Load demo data, add one request, check the priority reason, then copy a suggested reply.</p>
          </div>
          <ol className="checklist">
            {judgeChecklist.map(step => (
              <li key={step.text} className={step.done ? "doneStep" : ""}>
                <span className="checkIcon" aria-hidden="true">{step.done ? "✓" : ""}</span>
                {step.text}
              </li>
            ))}
          </ol>
          <button className="primary" onClick={loadDemo}>Start judge mode</button>
        </section>

        {/* ── Main layout ── */}
        <div className="layout">
          <div className="boardWrap">
            {/* Toolbar */}
            <div className="toolbar">
              <div className="searchWrap">
                <span className="searchIcon" aria-hidden="true">⌕</span>
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search name, message, status…"
                  aria-label="Search requests"
                />
              </div>
              <div className="filterSelect">
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value as Category | "All")}
                  aria-label="Filter by category"
                >
                  <option value="All">All categories</option>
                  {categories.map(c => <option key={c} value={c}>{catEmoji[c]} {c}</option>)}
                </select>
              </div>
              <a className="templateLink" href="#templates">↓ Templates</a>
            </div>

            {/* Mobile column tabs */}
            <div className="mobileTabs" role="tablist" aria-label="Board columns">
              {statuses.map(s => {
                const count = visibleItems.filter(i => i.status === s).length;
                return (
                  <button
                    key={s}
                    role="tab"
                    aria-selected={activeTab === s}
                    className={`mobileTab${activeTab === s ? " active" : ""}`}
                    onClick={() => setActiveTab(s)}
                  >
                    <span className={`columnDot ${statusDotClass[s]}`} style={{ display: "inline-block" }} />
                    {s} {count > 0 && <span>({count})</span>}
                  </button>
                );
              })}
            </div>

            {/* Board */}
            <div className="board" aria-label="Helpdesk board">
              {statuses.map(status => {
                const colItems = visibleItems.filter(i => i.status === status);
                return (
                  <section
                    key={status}
                    className={`column${activeTab !== status ? " mobileHidden" : ""}`}
                    aria-label={`${status} column`}
                  >
                    <div className="columnHeader">
                      <span className={`columnDot ${statusDotClass[status]}`} aria-hidden="true" />
                      <span className="columnTitle">{status}</span>
                      <span className="columnCount">{colItems.length}</span>
                    </div>
                    {colItems.length === 0 && (
                      <div className="emptyState">
                        <span className="emptyEmoji" aria-hidden="true">＋</span>
                        <p>Nothing here yet.</p>
                        <button className="ghost" onClick={() => addSample(status)}>Add sample</button>
                      </div>
                    )}
                    {colItems.map(renderCard)}
                  </section>
                );
              })}
            </div>
          </div>

          {/* ── Intake panel ── */}
          <form className="panel intakePanel" onSubmit={addItem} aria-label="Add a request">
            <p className="sectionLabel">Public intake</p>
            <p className="panelTitle">Add a request</p>
            <label>
              <span className="labelText">Name</span>
              <input value={name}    onChange={e => setName(e.target.value)}    placeholder="Full name" />
            </label>
            <label>
              <span className="labelText">Contact</span>
              <input value={contact} onChange={e => setContact(e.target.value)} placeholder="Email or phone" />
            </label>
            <label>
              <span className="labelText">Request type</span>
              <select value={typeChoice} onChange={e => setTypeChoice(e.target.value as TypeChoice)}>
                <option value="Auto">Auto classify</option>
                {categories.map(c => <option key={c} value={c}>{catEmoji[c]} {c}</option>)}
              </select>
            </label>
            <label>
              <span className="labelText">Urgency</span>
              <select value={urgency} onChange={e => setUrgency(e.target.value as Urgency)}>
                {urgencies.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </label>
            <label>
              <span className="labelText">Message</span>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Describe the request in plain words"
                rows={5}
              />
            </label>
            <button type="submit" className="primary" style={{ width: "100%", marginBottom: ".5rem" }}>
              Save request
            </button>
            <hr className="panelDivider" />
            <button type="button" className="ghost dangerGhost" style={{ width: "100%" }} onClick={clearBoard}>
              Clear board
            </button>
            <p className="hint" style={{ marginTop: ".75rem" }}>
              CSV import accepts: name, contact, category, urgency, message, status.
            </p>
          </form>
        </div>

        {/* ── Reply templates ── */}
        <section className="panel templates" id="templates" aria-label="Reply templates">
          <p className="sectionLabel">Fast replies</p>
          <p className="panelTitle">Reply templates</p>
          <div className="templateGrid">
            {categories.map(cat => (
              <article className="templateCard" key={cat}>
                <h3>{catEmoji[cat]} {cat}</h3>
                <p>{replyTemplates[cat]}</p>
                <button className="ghost" onClick={() => void copyText(replyTemplates[cat], `${cat} template`)}>
                  Copy template
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* ── Built with Kiro ── */}
        <section className="panel kiroPanel" aria-label="Built with Kiro">
          <p className="sectionLabel">Built with Kiro</p>
          <p className="panelTitle">Specs, steering, and hooks kept the build focused.</p>
          <div className="kiroGrid">
            <article className="kiroCard">
              <div className="kiroCardIcon">📐</div>
              <h3>Specs</h3>
              <p>The .kiro specs define the intake form, board columns, priority score, reply templates, CSV tools, and demo data. The spec drove the order of work.</p>
            </article>
            <article className="kiroCard">
              <div className="kiroCardIcon">🧭</div>
              <h3>Steering</h3>
              <p>Steering notes keep the app simple, honest, and easy to test — no login, no heavy setup, calm and readable on every screen.</p>
            </article>
            <article className="kiroCard">
              <div className="kiroCardIcon">🪝</div>
              <h3>Hooks</h3>
              <p>Two active agent hooks: one reminds the builder to run typecheck after saving logic files; one checks tasks.md stays in sync when a spec changes.</p>
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
