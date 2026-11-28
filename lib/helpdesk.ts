export type Category = "School" | "Order" | "Support" | "General";
export type Status = "New" | "In progress" | "Waiting" | "Done";
export type Urgency = "Low" | "Normal" | "High" | "Urgent";

export interface HelpdeskItem {
  id: string;
  name: string;
  contact: string;
  category: Category;
  urgency: Urgency;
  message: string;
  status: Status;
  createdAt: number;
}

export const categories: Category[] = ["School", "Order", "Support", "General"];
export const statuses: Status[] = ["New", "In progress", "Waiting", "Done"];
export const urgencies: Urgency[] = ["Low", "Normal", "High", "Urgent"];

const schoolWords = ["absence", "absent", "class", "teacher", "student", "school", "homework", "exam", "admission", "fee slip", "result", "timetable"];
const orderWords = ["order", "delivery", "price", "buy", "product", "mattress", "bed", "payment", "invoice", "stock", "size", "color", "colour"];
const supportWords = ["login", "error", "broken", "not working", "password", "refund", "complaint", "issue", "problem", "failed", "blocked", "help"];

export function classifyMessage(message: string, selected: Category | "Auto"): Category {
  if (selected !== "Auto") return selected;
  const text = message.toLowerCase();
  const schoolScore = countMatches(text, schoolWords);
  const orderScore = countMatches(text, orderWords);
  const supportScore = countMatches(text, supportWords);
  if (schoolScore === 0 && orderScore === 0 && supportScore === 0) return "General";
  if (schoolScore >= orderScore && schoolScore >= supportScore) return "School";
  if (orderScore >= supportScore) return "Order";
  return "Support";
}

function countMatches(text: string, words: string[]): number {
  return words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
}

export function priorityScore(item: HelpdeskItem, now = Date.now()): number {
  const urgencyBase: Record<Urgency, number> = { Low: 10, Normal: 30, High: 60, Urgent: 85 };
  const categoryBoost: Record<Category, number> = { School: 6, Order: 8, Support: 10, General: 2 };
  const text = item.message.toLowerCase();
  let score = urgencyBase[item.urgency] + categoryBoost[item.category];
  if (text.includes("urgent") || text.includes("today") || text.includes("emergency")) score += 10;
  if (text.includes("blocked") || text.includes("failed") || text.includes("not working")) score += 8;
  if (text.includes("payment") || text.includes("exam")) score += 5;
  const ageHours = Math.max(0, Math.floor((now - item.createdAt) / 3600000));
  score += Math.min(12, ageHours);
  if (item.status === "Done") return Math.min(score, 20);
  return Math.min(100, score);
}

export function priorityReason(item: HelpdeskItem, now = Date.now()): string {
  const text = item.message.toLowerCase();
  const reasons: string[] = [`${item.urgency} urgency`, `${item.category} type`];
  if (text.includes("urgent") || text.includes("today") || text.includes("emergency")) reasons.push("time keyword");
  if (text.includes("blocked") || text.includes("failed") || text.includes("not working")) reasons.push("blocked keyword");
  if (text.includes("payment")) reasons.push("payment keyword");
  if (text.includes("exam")) reasons.push("exam keyword");
  const ageHours = Math.max(0, Math.floor((now - item.createdAt) / 3600000));
  if (ageHours >= 1) reasons.push(`waiting ${ageHours} hr`);
  if (item.status === "Done") return "Done status keeps score low";
  return reasons.join(", ");
}

export function suggestedReply(item: HelpdeskItem): string {
  const firstName = item.name.trim().split(" ")[0] || "there";
  if (item.category === "School") {
    return `Hello ${firstName}, thank you for your message. We have noted your school request and will confirm the next step shortly.`;
  }
  if (item.category === "Order") {
    return `Hello ${firstName}, thank you for your order message. We will confirm availability, price, and delivery details shortly.`;
  }
  if (item.category === "Support") {
    return `Hello ${firstName}, thank you for reporting this. We are checking the issue and will update you with the next step shortly.`;
  }
  return `Hello ${firstName}, thank you for your message. We have received it and will reply with the next step shortly.`;
}

export const replyTemplates: Record<Category, string> = {
  School: "Hello, thank you for your message. We have noted your school request and will confirm the next step shortly.",
  Order: "Hello, thank you for your order message. We will confirm availability, price, and delivery details shortly.",
  Support: "Hello, thank you for reporting this. We are checking the issue and will update you with the next step shortly.",
  General: "Hello, thank you for your message. We have received it and will reply with the next step shortly."
};

export function makeId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function demoItems(now = Date.now()): HelpdeskItem[] {
  return [
    {
      id: makeId() + "a",
      name: "Ayesha Khan",
      contact: "ayesha@example.com",
      category: "School",
      urgency: "High",
      message: "My child will be absent from class today because of fever. Please mark the absence for today.",
      status: "New",
      createdAt: now - 3600000
    },
    {
      id: makeId() + "b",
      name: "Bilal Ahmed",
      contact: "bilal@example.com",
      category: "Order",
      urgency: "Normal",
      message: "I want to order a queen size mattress. Please confirm price and delivery time.",
      status: "In progress",
      createdAt: now - 7200000
    },
    {
      id: makeId() + "c",
      name: "Sara Malik",
      contact: "sara@example.com",
      category: "Support",
      urgency: "Urgent",
      message: "The login page shows an error and I am blocked. Please help me sign in today.",
      status: "New",
      createdAt: now - 1800000
    },
    {
      id: makeId() + "d",
      name: "Usman Tariq",
      contact: "usman@example.com",
      category: "General",
      urgency: "Low",
      message: "Please share your office timing for this week.",
      status: "Waiting",
      createdAt: now - 86400000
    },
    {
      id: makeId() + "e",
      name: "Fatima Noor",
      contact: "fatima@example.com",
      category: "Order",
      urgency: "High",
      message: "Payment is done for my bed order. Please confirm the delivery date.",
      status: "Done",
      createdAt: now - 172800000
    },
    {
      id: makeId() + "f",
      name: "Ali Raza",
      contact: "ali@example.com",
      category: "School",
      urgency: "Normal",
      message: "Please share the exam timetable for class seven.",
      status: "In progress",
      createdAt: now - 5400000
    }
  ];
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (char === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((value) => value.length > 0));
}

function normalizeCategory(value: string | undefined, message: string): Category {
  const found = categories.find((category) => category.toLowerCase() === (value || "").toLowerCase());
  return found || classifyMessage(message, "Auto");
}

function normalizeStatus(value: string | undefined): Status {
  const found = statuses.find((status) => status.toLowerCase() === (value || "").toLowerCase());
  return found || "New";
}

function normalizeUrgency(value: string | undefined): Urgency {
  const found = urgencies.find((urgency) => urgency.toLowerCase() === (value || "").toLowerCase());
  return found || "Normal";
}

export function itemsFromCsv(text: string): HelpdeskItem[] {
  const rows = parseCsvRows(text);
  if (rows.length === 0) return [];
  const headers = rows[0].map((header) => header.toLowerCase());
  const hasHeader = headers.includes("message") || headers.includes("name");
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const indexOf = (name: string, fallback: number) => {
    const found = headers.indexOf(name);
    return found >= 0 ? found : fallback;
  };
  return dataRows.map((row, index) => {
    const message = row[indexOf("message", 4)] || row[0] || "Imported request";
    return {
      id: makeId() + index,
      name: row[indexOf("name", 0)] || "Imported contact",
      contact: row[indexOf("contact", 1)] || "No contact given",
      category: normalizeCategory(row[indexOf("category", 2)], message),
      urgency: normalizeUrgency(row[indexOf("urgency", 3)]),
      message,
      status: normalizeStatus(row[indexOf("status", 5)]),
      createdAt: Date.now()
    };
  });
}

function csvCell(value: string | number): string {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function itemsToCsv(items: HelpdeskItem[]): string {
  const header = ["name", "contact", "category", "urgency", "message", "status", "priority", "suggestedReply"];
  const lines = items.map((item) =>
    [item.name, item.contact, item.category, item.urgency, item.message, item.status, priorityScore(item), suggestedReply(item)].map(csvCell).join(",")
  );
  return [header.join(","), ...lines].join("\n");
}
