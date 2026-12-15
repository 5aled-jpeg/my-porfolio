export const ABOUT_ME_FILE_ID = "file_about_me_txt";

export const ABOUT_ME_TEXT =
  "I am Khaled. I build things on the web until they stop feeling like pages and start feeling like objects you can actually touch. Most of my nights go into chasing small details nobody asked for — the timing of a transition, the weight of a curve, the way light sits on glass. I care about restraint. Less noise, cleaner lines, better rhythm. Outside the screen, it is usually late drives, Frank Ocean or Pink Floyd playing in the background, classic cars, and getting lost in worlds like Dark Souls, Half-Life, and Resident Evil 4. I do not build to fill space. I build things I actually want to live inside.";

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

const ABOUT_ME_SEED_KEY = "os_has_about_me_file_v1";

/**
 * Ensures `about me.txt` exists on the Desktop while preserving all other desktop files.
 */
export function ensureAboutMeFile(existingFiles = []) {
  const list = Array.isArray(existingFiles) ? existingFiles : [];
  const hasSeeded =
    typeof localStorage !== "undefined" && localStorage.getItem(ABOUT_ME_SEED_KEY);

  if (hasSeeded && list.some((f) => f.id === ABOUT_ME_FILE_ID)) {
    return { files: list, changed: false };
  }

  const byId = new Map(list.map((f) => [f.id, f]));
  let changed = !hasSeeded;

  if (!byId.has(ABOUT_ME_FILE_ID)) {
    byId.set(ABOUT_ME_FILE_ID, ABOUT_ME_DESKTOP_FILE);
    changed = true;
  }

  const merged = Array.from(byId.values());
  if (typeof localStorage !== "undefined" && changed) {
    localStorage.setItem("os_desktop_files", JSON.stringify(merged));
    localStorage.setItem(ABOUT_ME_SEED_KEY, "true");
  }

  return { files: merged, changed };
}
