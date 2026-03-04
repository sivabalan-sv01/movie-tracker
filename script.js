const STORAGE_KEY = "movieTracker.movies";
const THEME_STORAGE_KEY = "movieTracker.theme";

const form = document.getElementById("movie-form");
const titleInput = document.getElementById("movie-title");
const movieList = document.getElementById("movie-list");
const addMovieButton = document.getElementById("add-movie-btn");
const editToggleButton = document.getElementById("edit-toggle-btn");
const themeSwitch = document.getElementById("theme-switch");

let movies = loadMovies();
let editMode = false;
let expandedMovieId = null;

initializeTheme();
syncAddMovieButton();
syncEditButton();
renderMovies();

addMovieButton.addEventListener("click", () => {
  const formIsHidden = form.classList.contains("hidden");

  if (formIsHidden) {
    form.classList.remove("hidden");
    titleInput.focus();
  } else {
    form.classList.add("hidden");
    form.reset();
  }

  syncAddMovieButton();
});

editToggleButton.addEventListener("click", () => {
  editMode = !editMode;
  syncEditButton();
  renderMovies();
});

themeSwitch.addEventListener("change", () => {
  applyTheme(themeSwitch.checked);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = formatMovieTitle(titleInput.value);
  if (!title) {
    return;
  }

  movies.unshift({
    id: crypto.randomUUID(),
    title,
    watched: false,
    createdAt: new Date().toISOString(),
    watchedOn: null,
  });

  saveMovies();
  renderMovies();
  form.reset();
  form.classList.add("hidden");
  syncAddMovieButton();
});

function renderMovies() {
  movieList.innerHTML = "";

  if (movies.length === 0) {
    const empty = document.createElement("li");
    empty.className = "movie-item empty-state";
    empty.textContent = "No movies yet. Add one above.";
    movieList.appendChild(empty);
    return;
  }

  movies.forEach((movie) => {
    const item = document.createElement("li");
    item.className = "movie-item";

    const summary = document.createElement("div");
    summary.className = "movie-summary";
    summary.setAttribute("role", "button");
    summary.setAttribute("tabindex", "0");
    summary.setAttribute("aria-expanded", String(expandedMovieId === movie.id));
    summary.addEventListener("click", () => {
      expandedMovieId = expandedMovieId === movie.id ? null : movie.id;
      renderMovies();
    });
    summary.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        expandedMovieId = expandedMovieId === movie.id ? null : movie.id;
        renderMovies();
      }
    });

    const left = document.createElement("div");
    left.className = "movie-left";

    const title = document.createElement("span");
    title.className = `movie-title${movie.watched ? " watched" : ""}`;
    title.textContent = movie.title;

    const watchControl = document.createElement("div");
    watchControl.className = "watch-control";

    const watchLabel = document.createElement("label");
    watchLabel.className = "switch";
    watchLabel.setAttribute("aria-label", `Update watched status for ${movie.title}`);

    const watchInput = document.createElement("input");
    watchInput.type = "checkbox";
    watchInput.checked = movie.watched;
    const canMarkWatchedInNormalMode = !editMode && !movie.watched;
    const canToggleFreelyInEditMode = editMode;
    watchInput.disabled = !(canMarkWatchedInNormalMode || canToggleFreelyInEditMode);
    watchInput.addEventListener("change", () => {
      if (!editMode && !movie.watched) {
        movie.watched = true;
        movie.watchedOn = new Date().toISOString();
      } else if (editMode) {
        const wasWatched = movie.watched;
        movie.watched = watchInput.checked;
        if (!wasWatched && movie.watched) {
          movie.watchedOn = new Date().toISOString();
        }
        if (!movie.watched) {
          movie.watchedOn = null;
        }
      } else {
        return;
      }

      saveMovies();
      renderMovies();
    });

    const slider = document.createElement("span");
    slider.className = "slider";
    slider.setAttribute("aria-hidden", "true");

    watchLabel.appendChild(watchInput);
    watchLabel.appendChild(slider);

    const watchState = document.createElement("span");
    watchState.className = "watch-state";
    watchState.textContent = movie.watched ? "Watched" : "Not Watched";

    const remove = document.createElement("button");
    remove.className = "remove-btn";
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${movie.title}`);
    remove.title = "Delete movie";

    const removeIcon = document.createElement("img");
    removeIcon.src = "icons/delete.png";
    removeIcon.alt = "";
    removeIcon.className = "remove-icon";
    remove.appendChild(removeIcon);

    remove.addEventListener("click", () => {
      movies = movies.filter((entry) => entry.id !== movie.id);
      saveMovies();
      renderMovies();
    });

    left.appendChild(title);
    item.appendChild(left);

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    actions.addEventListener("keydown", (event) => {
      event.stopPropagation();
    });
    watchControl.appendChild(watchLabel);
    watchControl.appendChild(watchState);
    actions.appendChild(watchControl);
    if (editMode) {
      actions.appendChild(remove);
    }

    summary.appendChild(left);
    summary.appendChild(actions);
    item.appendChild(summary);

    const details = document.createElement("div");
    details.className = `movie-details${expandedMovieId === movie.id ? " expanded" : ""}`;

    const detailsRow = document.createElement("div");
    detailsRow.className = "detail-row";

    const added = document.createElement("span");
    added.className = "detail-line";
    added.textContent = `Date Added: ${formatDate(movie.createdAt)}`;
    detailsRow.appendChild(added);

    if (movie.watched && movie.watchedOn) {
      const watchedOn = document.createElement("span");
      watchedOn.className = "detail-line";
      watchedOn.textContent = `Watched on: ${formatDate(movie.watchedOn)}`;
      detailsRow.appendChild(watchedOn);
    }

    details.appendChild(detailsRow);
    item.appendChild(details);
    movieList.appendChild(item);
  });
}

function syncAddMovieButton() {
  addMovieButton.textContent = form.classList.contains("hidden") ? "Add Movie" : "Close";
}

function syncEditButton() {
  editToggleButton.textContent = editMode ? "Save" : "Edit";
  editToggleButton.classList.toggle("is-active", editMode);
}

function loadMovies() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return [];
    }

    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((entry) => typeof entry?.title === "string")
      .map((entry) => ({
        id: String(entry.id || crypto.randomUUID()),
        title: entry.title.trim(),
        watched: Boolean(entry.watched),
        createdAt: asIsoDate(entry.createdAt),
        watchedOn: entry.watched ? asOptionalIsoDate(entry.watchedOn) || asIsoDate(entry.createdAt) : null,
      }))
      .filter((entry) => entry.title.length > 0);
  } catch {
    return [];
  }
}

function saveMovies() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "dark") {
    applyTheme(true);
    return;
  }

  if (savedTheme === "light") {
    applyTheme(false);
    return;
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark);
}

function applyTheme(isDark) {
  document.body.classList.toggle("dark-theme", isDark);
  themeSwitch.checked = isDark;
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
}

function asIsoDate(value) {
  if (typeof value !== "string") {
    return new Date().toISOString();
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString();
  }

  return date.toISOString();
}

function asOptionalIsoDate(value) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
}

function formatMovieTitle(value) {
  const title = value.trim().replace(/\s+/g, " ");
  if (!title) {
    return "";
  }

  const lettersOnly = title.replace(/[^A-Za-z]/g, "");
  if (lettersOnly && lettersOnly === lettersOnly.toUpperCase()) {
    return title;
  }

  return title
    .split(" ")
    .map((word) => word.replace(/^([a-z])/, (match) => match.toUpperCase()))
    .join(" ");
}
