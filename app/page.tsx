"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

type TypeChoice = Category | "Auto";

interface JudgeSteps {
  demoLoaded: boolean;
  added: boolean;
  reviewed: boolean;
  copied: boolean;
}

const sampleByStatus: Record<Status, Omit<HelpdeskItem, "id" | "createdAt" | "status">> = {
  New: {
    name: "Noor Fatima",
    contact: "noor@example.com",
    category: "Support",
    urgency: "High",
    message: "The payment page failed today and I need help with my order."
  },
  "In progress": {
    name: "Hamza Ali",
    contact: "hamza@example.com",
    category: "Order",
    urgency: "Normal",
    message: "Please confirm the price and delivery time for a single bed."
  },
  Waiting: {
    name: "Iqra Shah",
    contact: "iqra@example.com",
    category: "School",
    urgency: "Normal",
    message: "Please share the exam result date for class six."
  },
  Done: {
    name: "Danish Raza",
    contact: "danish@example.com",
    category: "General",
    urgency: "Low",
    message: "Thank you. My question about office timing is solved."
  }
};

export default function Home() {
  const [items, setItems] = useState<HelpdeskItem[]>(() => demoItems());
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [typeChoice, setTypeChoice] = useState<TypeChoice>("Auto");
  const [urgency, setUrgency] = useState<Urgency>("Normal");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "All">("All");
  const [notice, setNotice] = useState("Demo data is ready. Add a request or copy a suggested reply to test the board.");
  const [judgeSteps, setJudgeSteps] = useState<JudgeSteps>({ demoLoaded: true, added: false, reviewed: true, copied: false });
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as HelpdeskItem[];
        setItems(parsed);
        setJudgeSteps((current) => ({ ...current, demoLoaded: parsed.length > 0, reviewed: parsed.length > 0 }));
      } catch {
        setItems(demoItems());
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items
      .filter((item) => categoryFilter === "All" || item.category === categoryFilter)
      .filter((item) => {
        if (!query) return true;
        return [item.name, item.contact, item.category, item.message, item.status].join(" ").toLowerCase().includes(query);
      })
      .sort((a, b) => priorityScore(b) - priorityScore(a));
  }, [items, search, categoryFilter]);

  const stats = useMemo(() => {
    return {
      total: items.length,
      high: items.filter((item) => priorityScore(item) >= 70 && item.status !== "Done").length,
      waiting: items.filter((item) => item.status === "Waiting").length,
      done: items.filter((item) => item.status === "Done").length
    };
  }, [items]);

  function markJudgeStep(step: keyof JudgeSteps) {
    setJudgeSteps((current) => ({ ...current, [step]: true }));
  }

  function addItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanMessage = message.trim();
    if (!name.trim() || !contact.trim() || !cleanMessage) {
      setNotice("Please add name, contact, and message before saving.");
      return;
    }
    const item: HelpdeskItem = {
      id: makeId(),
      name: name.trim(),
      contact: contact.trim(),
      category: classifyMessage(cleanMessage, typeChoice),
      urgency,
      message: cleanMessage,
      status: "New",
      createdAt: Date.now()
    };
    setItems((current) => [item, ...current]);
    setName("");
    setContact("");
    setMessage("");
    setTypeChoice("Auto");
    setUrgency("Normal");
    markJudgeStep("added");
    markJudgeStep("reviewed");
    setNotice("Request saved. It is now on the board with a category, a priority score, and a suggested reply.");
  }

  function addSample(status: Status) {
    const sample = sampleByStatus[status];
    const item: HelpdeskItem = { ...sample, id: makeId(), status, createdAt: Date.now() };
    setItems((current) => [item, ...current]);
    markJudgeStep("added");
    markJudgeStep("reviewed");
    setNotice(`Sample request added to ${status}. Check its category, priority reason, and suggested reply.`);
  }

  function loadDemo() {
    setItems(demoItems());
    setJudgeSteps({ demoLoaded: true, added: false, reviewed: true, copied: false });
    setNotice("Demo data loaded. Add one request, check a priority reason, then copy a suggested reply.");
  }

  function clearBoard() {
    const confirmed = window.confirm("Clear the whole board? This removes saved requests from this browser.");
    if (!confirmed) return;
    setItems([]);
    setJudgeSteps({ demoLoaded: false, added: false, reviewed: false, copied: false });
    setNotice("Board cleared. Add a request or load demo data when you are ready.");
  }

  function moveItem(id: string, status: Status) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    markJudgeStep("reviewed");
  }

  function nextStatus(status: Status): Status {
    if (status === "New") return "In progress";
    if (status === "In progress") return "Done";
    if (status === "Waiting") return "In progress";
    return "Done";
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      markJudgeStep("copied");
      setNotice(`${label} copied. Paste it into your reply channel when ready.`);
    } catch {
      setNotice("Copy was blocked by the browser. Select the reply text and copy it manually.");
    }
  }

  function exportCsv() {
    const blob = new Blob([itemsToCsv(visibleItems)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "formstein-helpdesk.csv";
    link.click();
    URL.revokeObjectURL(url);
    setNotice("CSV export ready. The file includes priority scores and suggested replies.");
  }

  async function importCsv(file: File) {
    const text = await file.text();
    const imported = itemsFromCsv(text);
    if (imported.length === 0) {
      setNotice("No rows were found in that file. Check the file and try again.");
      return;
    }
    setItems((current) => [...imported, ...current]);
    markJudgeStep("added");
    markJudgeStep("reviewed");
    setNotice(`${imported.length} requests imported. Review the board and move each card as work starts.`);
  }

  function createdLabel(createdAt: number): string {
    const minutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60000));
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    return `${days} day ago`;
  }

  const judgeChecklist = [
    { done: judgeSteps.demoLoaded, text: "Load demo data" },
    { done: judgeSteps.added, text: "Add a request" },
    { done: judgeSteps.reviewed, text: "See category and priority reason" },
    { done: judgeSteps.copied, text: "Copy a suggested reply" }
  ];

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Formstein Helpdesk</p>
          <h1>One board for school requests, shop orders, and support messages.</h1>
          <p className="lead">
            Small teams often receive requests in many places. Formstein Helpdesk brings them into one calm board, sorts each request, sets priority, and suggests the next reply.
          </p>
          <div className="heroActions">
            <button type="button" className="primaryLarge" onClick={loadDemo}>Try demo data</button>
            <button type="button" className="ghost" onClick={exportCsv}>Export CSV</button>
            <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>Import CSV</button>
            <input
              ref={fileRef}
              className="hiddenInput"
              type="file"
              accept=".csv,text/csv"
              aria-label="Import CSV file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importCsv(file);
                event.target.value = "";
              }}
            />
          </div>
          <p className="heroNote">No login is needed. Data is saved in this browser for testing.</p>
        </div>
        <div className="stats" aria-label="Board summary">
          <div><strong>{stats.total}</strong><span>Total requests</span></div>
          <div><strong>{stats.high}</strong><span>High priority</span></div>
          <div><strong>{stats.waiting}</strong><span>Waiting</span></div>
          <div><strong>{stats.done}</strong><span>Done</span></div>
        </div>
      </section>

      <section className="judgePanel" aria-label="Judge mode">
        <div>
          <p className="sectionLabel">Judge mode</p>
          <h2>Test the full flow in three minutes.</h2>
          <p>Start with demo data, add one request, read the priority reason on a card, then copy a suggested reply.</p>
        </div>
        <ol className="checklist">
          {judgeChecklist.map((step) => (
            <li key={step.text} className={step.done ? "doneStep" : ""}>
              <span aria-hidden="true">{step.done ? "✓" : "○"}</span>
              {step.text}
            </li>
          ))}
        </ol>
        <button type="button" onClick={loadDemo}>Start judge mode</button>
      </section>

      <p className="notice" role="status">{notice}</p>

      <section className="layout">
        <div className="boardWrap">
          <div className="toolbar">
            <label>
              Search
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, message, or status" />
            </label>
            <label>
              Category
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as Category | "All")}>
                <option value="All">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <a className="templateLink" href="#templates">Reply templates</a>
          </div>

          <div className="board" aria-label="Helpdesk board">
            {statuses.map((status) => {
              const columnItems = visibleItems.filter((item) => item.status === status);
              return (
                <section className="column" key={status} aria-label={`${status} column`}>
                  <h2>{status}<span>{columnItems.length}</span></h2>
                  {columnItems.length === 0 ? (
                    <div className="emptyState">
                      <span className="emptyIcon" aria-hidden="true">+</span>
                      <p>No requests here yet.</p>
                      <button type="button" className="ghost" onClick={() => addSample(status)}>Add sample request</button>
                    </div>
                  ) : null}
                  {columnItems.map((item) => (
                    <article className="card" key={item.id}>
                      <div className="cardTop">
                        <strong>{item.name}</strong>
                        <span className="score">{priorityScore(item)}</span>
                      </div>
                      <div className="badgeRow">
                        <span className="badge categoryBadge">{item.category}</span>
                        <span className={`badge urgencyBadge urgency${item.urgency}`}>{item.urgency}</span>
                        <span className="timeLabel">{createdLabel(item.createdAt)}</span>
                      </div>
                      <p className="meta">{item.contact}</p>
                      <p>{item.message}</p>
                      <p className="reasonTag">{priorityReason(item)}</p>
                      <p className="reply">{suggestedReply(item)}</p>
                      <div className="cardActions">
                        <button type="button" onClick={() => void copyText(suggestedReply(item), "Suggested reply")}>Copy suggested reply</button>
                        <button type="button" className="ghost" onClick={() => moveItem(item.id, nextStatus(item.status))}>Move next</button>
                        <button type="button" className="ghost" onClick={() => moveItem(item.id, "Waiting")}>Waiting</button>
                        <button type="button" className="ghost" onClick={() => moveItem(item.id, "Done")}>Done</button>
                      </div>
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        </div>

        <form className="panel intakePanel" onSubmit={addItem}>
          <p className="sectionLabel">Public intake</p>
          <h2>Add a request</h2>
          <label>
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
          </label>
          <label>
            Contact
            <input value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Email or phone" />
          </label>
          <label>
            Request type
            <select value={typeChoice} onChange={(event) => setTypeChoice(event.target.value as TypeChoice)}>
              <option value="Auto">Auto classify</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label>
            Urgency
            <select value={urgency} onChange={(event) => setUrgency(event.target.value as Urgency)}>
              {urgencies.map((entry) => (
                <option key={entry} value={entry}>{entry}</option>
              ))}
            </select>
          </label>
          <label>
            Message
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write the request in simple words" rows={5} />
          </label>
          <button type="submit">Save request</button>
          <button type="button" className="ghost dangerGhost" onClick={clearBoard}>Clear board</button>
          <p className="hint">CSV columns can be name, contact, category, urgency, message, and status.</p>
          <p className="hint">Data is saved in this browser. Clear board asks before removing saved requests.</p>
        </form>
      </section>

      <section className="panel templates" id="templates">
        <p className="sectionLabel">Fast replies</p>
        <h2>Reply templates</h2>
        <div className="templateGrid">
          {categories.map((category) => (
            <article key={category}>
              <h3>{category}</h3>
              <p>{replyTemplates[category]}</p>
              <button type="button" className="ghost" onClick={() => void copyText(replyTemplates[category], `${category} template`)}>Copy template</button>
            </article>
          ))}
        </div>
      </section>

      <section className="panel kiroPanel">
        <p className="sectionLabel">Built with Kiro</p>
        <h2>Specs, steering, and hooks kept the build focused.</h2>
        <div className="kiroGrid">
          <article>
            <h3>Specs</h3>
            <p>The .kiro specs describe the intake form, board columns, priority score, reply templates, CSV tools, and demo data.</p>
          </article>
          <article>
            <h3>Steering</h3>
            <p>Steering notes keep the app simple, honest, and easy to test with no login and no heavy setup.</p>
          </article>
          <article>
            <h3>Hooks</h3>
            <p>Hook notes remind the builder to check the spec and run tests after changes, so features stay working.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
