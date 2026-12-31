export type Profile = { id: string; email: string };

export type IssueComment = {
  id: string;
  content: string;
  created_at: string;
  profiles: { email: string } | null;
};

export type Issue = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  type: string;
  assigned_to: string | null;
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
