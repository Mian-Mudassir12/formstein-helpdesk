"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  categories,
  classifyMessage,
  demoItems,
  itemsFromCsv,
  itemsToCsv,
  makeId,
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

export default function Home() {
  const [items, setItems] = useState<HelpdeskItem[]>([]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [typeChoice, setTypeChoice] = useState<TypeChoice>("Auto");
  const [urgency, setUrgency] = useState<Urgency>("Normal");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "All">("All");
  const [notice, setNotice] = useState("Add a request or load demo data to see the board in action.");
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      try {
        setItems(JSON.parse(saved) as HelpdeskItem[]);
      } catch {
        setItems(demoItems());
      }
    } else {
      setItems(demoItems());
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
    setNotice("Request saved. It is now on the board with a priority score and a suggested reply.");
  }

  function loadDemo() {
    setItems(demoItems());
    setNotice("Demo data loaded. Try moving cards, copying replies, and exporting the board.");
  }

  function clearBoard() {
    setItems([]);
    setNotice("Board cleared. Add a request or load demo data when you are ready.");
  }

  function moveItem(id: string, status: Status) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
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
    setNotice(`${imported.length} requests imported. Review the board and move each card as work starts.`);
  }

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
            <button type="button" onClick={loadDemo}>Load demo data</button>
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
        </div>
        <div className="stats" aria-label="Board summary">
          <div><strong>{stats.total}</strong><span>Total requests</span></div>
          <div><strong>{stats.high}</strong><span>High priority</span></div>
          <div><strong>{stats.waiting}</strong><span>Waiting</span></div>
          <div><strong>{stats.done}</strong><span>Done</span></div>
        </div>
      </section>

      <p className="notice" role="status">{notice}</p>

      <section className="layout">
        <form className="panel" onSubmit={addItem}>
          <h2>Public intake form</h2>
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
          <button type="button" className="ghost" onClick={clearBoard}>Clear board</button>
          <p className="hint">CSV columns can be name, contact, category, urgency, message, and status.</p>
        </form>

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
          </div>

          <div className="board" aria-label="Helpdesk board">
            {statuses.map((status) => {
              const columnItems = visibleItems.filter((item) => item.status === status);
              return (
                <section className="column" key={status} aria-label={`${status} column`}>
                  <h2>{status}<span>{columnItems.length}</span></h2>
                  {columnItems.length === 0 ? <p className="empty">No requests here yet.</p> : null}
                  {columnItems.map((item) => (
                    <article className="card" key={item.id}>
                      <div className="cardTop">
                        <strong>{item.name}</strong>
                        <span className="score">{priorityScore(item)}</span>
                      </div>
                      <p className="meta">{item.category} · {item.urgency} · {item.contact}</p>
                      <p>{item.message}</p>
                      <p className="reply">{suggestedReply(item)}</p>
                      <div className="cardActions">
                        <button type="button" onClick={() => moveItem(item.id, nextStatus(item.status))}>Move next</button>
                        <button type="button" className="ghost" onClick={() => moveItem(item.id, "Waiting")}>Waiting</button>
                        <button type="button" className="ghost" onClick={() => moveItem(item.id, "Done")}>Done</button>
                        <button type="button" className="ghost" onClick={() => void copyText(suggestedReply(item), "Reply")}>Copy reply</button>
                      </div>
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section className="panel templates">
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
    </main>
  );
}
