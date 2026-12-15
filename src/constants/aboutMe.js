export const ABOUT_ME_FILE_ID = "file_about_me_txt";

export const ABOUT_ME_BLOCKS = [
  {
    id: "intro",
    kind: "lead",
    text: "i'm khaled",
  },
  {
    id: "bio",
    kind: "body",
    text: "just a random curious developer who loves computers, numbers, and music.",
  },
  {
    id: "quote",
    kind: "quote",
    text: "“Everything around you that you call life was made up by people no smarter than you.”",
  },
  {
    id: "author",
    kind: "author",
    text: "— Steve Jobs",
  },
];

export const ABOUT_ME_TEXT = ABOUT_ME_BLOCKS.map((b) => b.text).join("\n\n");

export const ABOUT_ME_DESKTOP_FILE = {
  id: ABOUT_ME_FILE_ID,
  name: "about me.txt",
  type: "about_me",
  x: 40,
  y: 174,
  size: ABOUT_ME_TEXT.length,
  date: "2026-12-15T00:00:00Z",
  content: ABOUT_ME_TEXT,
};

const ABOUT_ME_SEED_KEY = "os_has_about_me_file_v2";

/**
 * Ensures `about me.txt` exists on the Desktop with the latest content
 * while preserving all other desktop files.
 */
export function ensureAboutMeFile(existingFiles = []) {
  const list = Array.isArray(existingFiles) ? existingFiles : [];
  const hasSeeded =
    typeof localStorage !== "undefined" && localStorage.getItem(ABOUT_ME_SEED_KEY);

  if (hasSeeded && list.some((f) => f.id === ABOUT_ME_FILE_ID)) {
    return { files: list, changed: false };
  }

  const byId = new Map(list.map((f) => [f.id, f]));
  const existing = byId.get(ABOUT_ME_FILE_ID);
  byId.set(ABOUT_ME_FILE_ID, {
    ...ABOUT_ME_DESKTOP_FILE,
    ...(existing ? { x: existing.x, y: existing.y } : {}),
    content: ABOUT_ME_TEXT,
    size: ABOUT_ME_TEXT.length,
  });

  const merged = Array.from(byId.values());
  if (typeof localStorage !== "undefined") {
    localStorage.setItem("os_desktop_files", JSON.stringify(merged));
    localStorage.setItem(ABOUT_ME_SEED_KEY, "true");
  }

  return { files: merged, changed: true };
}
