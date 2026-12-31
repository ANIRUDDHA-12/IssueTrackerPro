export type Profile = { id: string; email: string };

export type IssueComment = {
  id: string;
  content: string;
  created_at: string;
  profiles: { email: string } | null;
};

export type ChecklistItem = {
  id: string;
  text: string;
  is_done: boolean;
  created_at: string;
};

export type Issue = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  type: string;
  assigned_to: string | null;
  // Lower numbers sit higher in the list.
  position: number;
  // A plain day such as "2027-01-14", without a time or time zone.
  due_date: string | null;
  label_colors: string[];
  checklist_items: ChecklistItem[];
  comments: IssueComment[];
};

export const LISTS = [
  { id: "OPEN", name: "To do" },
  { id: "IN_PROGRESS", name: "In progress" },
  { id: "IN_REVIEW", name: "In review" },
  { id: "DONE", name: "Done" },
] as const;

export function isListId(value: string) {
  return LISTS.some((list) => list.id === value);
}

export function byPosition(a: Issue, b: Issue) {
  return a.position - b.position || a.id.localeCompare(b.id);
}

/**
 * Finds the positions to save so that a card lands at `index` in `cards`,
 * the sorted cards of the target list without the moved card itself.
 * Usually only the moved card changes. The result is in saving order.
 */
export function getPositionsForMove(id: string, cards: Issue[], index: number) {
  const above = cards[index - 1]?.position;
  const below = cards[index]?.position;

  if (above === undefined && below === undefined) return [{ id, position: 0 }];
  if (above === undefined) return [{ id, position: below - 1 }];
  if (below === undefined) return [{ id, position: above + 1 }];

  const middle = (above + below) / 2;
  if (middle > above && middle < below) return [{ id, position: middle }];

  // No number fits between the two, so push the cards above up to make room.
  let position = below - 1;
  const moves = [{ id, position }];
  for (let i = index - 1; i >= 0 && cards[i].position >= position; i--) {
    position -= 1;
    moves.unshift({ id: cards[i].id, position });
  }
  return moves;
}

// The database accepts the same ids, see database/002-dates-labels-checklists.sql.
export const LABEL_COLORS = [
  { id: "red", name: "Red", color: "#C4372B" },
  { id: "orange", name: "Orange", color: "#C25A00" },
  { id: "yellow", name: "Yellow", color: "#E8B800" },
  { id: "green", name: "Green", color: "#2E7D43" },
  { id: "teal", name: "Teal", color: "#0B7F86" },
  { id: "blue", name: "Blue", color: "#2A66C8" },
  { id: "purple", name: "Purple", color: "#7748B8" },
  { id: "pink", name: "Pink", color: "#BF3A7C" },
];

export function isDueDate(value: string) {
  if (!/^[2-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Catches days that don't exist, such as 31 February.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function formatDueDate(dueDate: string, today: string | null) {
  const isThisYear = !today || dueDate.slice(0, 4) === today.slice(0, 4);
  return new Date(`${dueDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: isThisYear ? undefined : "numeric",
  });
}

/** Finished cards are never late. `today` is null until the browser has told us the date. */
export function getDueState(issue: Issue, today: string | null) {
  if (!issue.due_date || !today || issue.status === "DONE") return null;
  if (issue.due_date < today) return "overdue";
  if (issue.due_date === today) return "today";
  const daysLeft = (Date.parse(issue.due_date) - Date.parse(today)) / 86_400_000;
  return daysLeft <= 7 ? "soon" : null;
}

// Every pair keeps white text readable, so any choice is safe.
export const BOARD_COLORS = [
  { id: "petrol", name: "Petrol", board: "#17505C", bar: "#0D3A44" },
  { id: "blue", name: "Blue", board: "#1B4F8A", bar: "#123761" },
  { id: "purple", name: "Purple", board: "#5A3E8C", bar: "#3F2A66" },
  { id: "plum", name: "Plum", board: "#7A2E55", bar: "#571E3B" },
  { id: "brown", name: "Brown", board: "#7A4310", bar: "#57300A" },
  { id: "green", name: "Green", board: "#1F6B4C", bar: "#134A34" },
  { id: "slate", name: "Slate", board: "#475569", bar: "#323D4D" },
  { id: "black", name: "Near-black", board: "#23282B", bar: "#14181A" },
];

export const BOARD_COLOR_COOKIE = "board-color";

export function getBoardColor(id: string | undefined) {
  return BOARD_COLORS.find((color) => color.id === id) ?? BOARD_COLORS[0];
}

export function saveBoardColor(id: string) {
  document.cookie = `${BOARD_COLOR_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
}

const AVATAR_COLORS = ["#8A4B12", "#5A3E8C", "#1F6B4C", "#7A2E55", "#1B4F8A"];

export function getAvatar(profile: Profile) {
  let sum = 0;
  for (const char of profile.id) sum += char.charCodeAt(0);
  return {
    initials: profile.email.slice(0, 2).toUpperCase(),
    color: AVATAR_COLORS[sum % AVATAR_COLORS.length],
  };
}
