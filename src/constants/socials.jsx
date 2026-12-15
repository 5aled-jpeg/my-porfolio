import React from "react";

export const SOCIAL_MEDIA_FOLDER_ID = "folder_untitled_default";

export const SOCIAL_ACCOUNTS = [
  {
    id: "social_telegram",
    name: "Telegram",
    handle: "@Mr_FantastiK1",
    platform: "telegram",
    type: "social_link",
    url: "https://t.me/Mr_FantastiK1",
    parentFolderId: SOCIAL_MEDIA_FOLDER_ID,
    size: 0,
    date: "2026-12-15T00:00:00Z",
  },
  {
    id: "social_instagram",
    name: "Instagram",
    handle: "@5aled_jpeg",
    platform: "instagram",
    type: "social_link",
    url: "https://www.instagram.com/5aled_jpeg/",
    parentFolderId: SOCIAL_MEDIA_FOLDER_ID,
    size: 0,
    date: "2026-12-15T00:00:00Z",
  },
  {
    id: "social_x",
    name: "X",
    handle: "@khalido158",
    platform: "x",
    type: "social_link",
    url: "https://x.com/khalido158",
    parentFolderId: SOCIAL_MEDIA_FOLDER_ID,
    size: 0,
    date: "2026-12-15T00:00:00Z",
  },
  {
    id: "social_discord",
    name: "Discord",
    handle: "sudo_5u",
    platform: "discord",
    type: "social_link",
    copyValue: "sudo_5u",
    parentFolderId: SOCIAL_MEDIA_FOLDER_ID,
    size: 0,
    date: "2026-12-15T00:00:00Z",
  },
  {
    id: "social_gmail",
    name: "Gmail",
    handle: "5aled.starsvg@gmail.com",
    platform: "gmail",
    type: "social_link",
    url: "https://mail.google.com/mail/?view=cm&to=5aled.starsvg@gmail.com",
    copyValue: "5aled.starsvg@gmail.com",
    parentFolderId: SOCIAL_MEDIA_FOLDER_ID,
    size: 0,
    date: "2026-12-15T00:00:00Z",
  },
];

const SOCIAL_SEED_KEY = "os_has_social_media_links_v2";

/**
 * Ensures Khaled's 4 social accounts are seeded inside the Social Media desktop folder
 * while preserving any user-created files.
 */
export function ensureSocialMediaFiles(existingFiles = []) {
  const list = Array.isArray(existingFiles) ? existingFiles : [];
  const hasSeeded =
    typeof localStorage !== "undefined" && localStorage.getItem(SOCIAL_SEED_KEY);

  if (hasSeeded && list.some((f) => f.parentFolderId === SOCIAL_MEDIA_FOLDER_ID)) {
    return { files: list, changed: false };
  }

  const byId = new Map(list.map((f) => [f.id, f]));
  let changed = !hasSeeded;

  for (const item of SOCIAL_ACCOUNTS) {
    if (!byId.has(item.id)) {
      byId.set(item.id, item);
      changed = true;
    }
  }

  const merged = Array.from(byId.values());
  if (typeof localStorage !== "undefined" && changed) {
    localStorage.setItem("os_desktop_files", JSON.stringify(merged));
    localStorage.setItem(SOCIAL_SEED_KEY, "true");
  }

  return { files: merged, changed };
}

/**
 * Crisp macOS-style squircle platform icons for Telegram, Instagram, X, and Discord.
 */
export function SocialPlatformIcon({ platform, className = "w-14 h-14" }) {
  if (platform === "telegram") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} drop-shadow-md shrink-0`}
        aria-label="Telegram"
      >
        <defs>
          <linearGradient id="tg-grad" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#37AEE2" />
            <stop offset="100%" stopColor="#1E96C8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#tg-grad)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke="white"
          strokeOpacity="0.22"
        />
        <path
          d="M47.6 18.8L42.1 44.8C41.7 46.6 40.6 47.1 39.1 46.2L30.8 40.1L26.8 43.9C26.4 44.4 26.0 44.8 25.1 44.8L25.7 36.3L41.1 22.4C41.8 21.8 41.0 21.5 40.1 22.0L21.0 34.0L12.8 31.4C11.0 30.8 11.0 29.6 13.2 28.8L45.2 16.4C46.7 15.9 48.0 16.8 47.6 18.8Z"
          fill="white"
        />
      </svg>
    );
  }

  if (platform === "instagram") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} drop-shadow-md shrink-0`}
        aria-label="Instagram"
      >
        <defs>
          <radialGradient id="ig-warm" cx="24%" cy="98%" r="108%">
            <stop offset="0%" stopColor="#FFD879" />
            <stop offset="22%" stopColor="#FAA954" />
            <stop offset="48%" stopColor="#E1306C" />
            <stop offset="76%" stopColor="#C13584" />
            <stop offset="100%" stopColor="#5851DB" />
          </radialGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#ig-warm)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke="white"
          strokeOpacity="0.24"
        />
        <rect
          x="15.5"
          y="15.5"
          width="33"
          height="33"
          rx="9.5"
          stroke="white"
          strokeWidth="3.4"
        />
        <circle cx="32" cy="32" r="8.2" stroke="white" strokeWidth="3.4" />
        <circle cx="42.4" cy="21.6" r="2.3" fill="white" />
      </svg>
    );
  }

  if (platform === "x") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} drop-shadow-md shrink-0`}
        aria-label="X"
      >
        <defs>
          <linearGradient id="x-grad" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#232327" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#x-grad)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke="white"
          strokeOpacity="0.16"
        />
        <path
          d="M35.3 29.4L48.1 14.5H45.0L33.9 27.4L25.0 14.5H14.8L28.2 34.0L14.8 49.5H17.9L29.6 35.9L39.0 49.5H49.2L35.3 29.4ZM31.1 34.2L29.7 32.3L18.9 16.8H23.6L32.3 29.2L33.7 31.2L45.1 47.4H40.4L31.1 34.2Z"
          fill="white"
        />
      </svg>
    );
  }

  if (platform === "discord") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} drop-shadow-md shrink-0`}
        aria-label="Discord"
      >
        <defs>
          <linearGradient id="dc-grad" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6E7BFF" />
            <stop offset="100%" stopColor="#4E5AE8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#dc-grad)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke="white"
          strokeOpacity="0.22"
        />
        <path
          d="M44.5 21.1C41.8 19.9 39.0 19.0 36.0 18.5C35.6 19.2 35.2 20.1 34.9 20.8C31.8 20.3 28.7 20.3 25.6 20.8C25.3 20.1 24.9 19.2 24.5 18.5C21.5 19.0 18.7 19.9 16.0 21.1C10.7 29.0 9.2 36.7 10.0 44.3C13.6 46.9 17.0 48.5 20.4 49.5C21.2 48.4 22.0 47.2 22.6 45.9C21.4 45.4 20.2 44.8 19.1 44.2C19.4 44.0 19.7 43.8 20.0 43.5C26.7 46.6 34.0 46.6 40.6 43.5C40.9 43.8 41.2 44.0 41.5 44.2C40.4 44.8 39.2 45.4 38.0 45.9C38.6 47.2 39.4 48.4 40.2 49.5C43.6 48.5 47.0 46.9 50.6 44.3C51.5 35.5 49.0 27.9 44.5 21.1ZM24.2 39.6C22.2 39.6 20.5 37.8 20.5 35.5C20.5 33.2 22.1 31.4 24.2 31.4C26.3 31.4 27.9 33.2 27.9 35.5C27.9 37.8 26.3 39.6 24.2 39.6ZM36.4 39.6C34.4 39.6 32.7 37.8 32.7 35.5C32.7 33.2 34.3 31.4 36.4 31.4C38.5 31.4 40.1 33.2 40.1 35.5C40.1 37.8 38.5 39.6 36.4 39.6Z"
          fill="white"
        />
      </svg>
    );
  }

  if (platform === "gmail") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} drop-shadow-md shrink-0`}
        aria-label="Gmail"
      >
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#FFFFFF" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke="black"
          strokeOpacity="0.08"
        />
        {/* Authentic Google Gmail 4-color M envelope mark */}
        <path
          d="M15 45V25.5L23.5 32V45H17C15.9 45 15 44.1 15 43Z"
          fill="#4285F4"
        />
        <path
          d="M40.5 45V32L49 25.5V43C49 44.1 48.1 45 47 45H40.5Z"
          fill="#34A853"
        />
        <path
          d="M40.5 32V21.2L46.4 16.8C48.1 15.5 50.5 16.7 50.5 18.8V24.4L40.5 32Z"
          fill="#FBBC04"
        />
        <path
          d="M23.5 32L32 38.4L40.5 32V21.2L32 27.6L23.5 21.2V32Z"
          fill="#EA4335"
        />
        <path
          d="M13.5 24.4V18.8C13.5 16.7 15.9 15.5 17.6 16.8L23.5 21.2V32L13.5 24.4Z"
          fill="#C5221F"
        />
      </svg>
    );
  }

  return null;
}
