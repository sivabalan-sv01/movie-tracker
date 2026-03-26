export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function normalizeMovieTitle(value) {
  const title = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!title) {
    throw new Error("Please enter a movie title.");
  }

  return title;
}

export function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getErrorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}
