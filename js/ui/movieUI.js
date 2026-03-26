import { escapeHtml, formatDate } from "../utils/helpers.js";

export function renderMovieView(container, state) {
  const watchedCount = state.movies.filter((movie) => movie.watched).length;
  const movieItems = state.movies.length
    ? state.movies
        .map(
          (movie) => `
            <li class="movie-card">
              <div class="movie-row">
                <div>
                  <p class="movie-title ${movie.watched ? "is-watched" : ""}">${escapeHtml(movie.title)}</p>
                  <div class="movie-meta">
                    <span>Added ${formatDate(movie.created_at)}</span>
                    ${
                      movie.watched_on
                        ? `<span>Watched ${formatDate(movie.watched_on)}</span>`
                        : `<span>Still on your watch list</span>`
                    }
                  </div>
                </div>

                <div class="movie-actions">
                  <button class="secondary-button" type="button" data-action="toggle-movie" data-movie-id="${movie.id}">
                    ${movie.watched ? "Mark Unwatched" : "Mark Watched"}
                  </button>
                  <button class="danger-button" type="button" data-action="delete-movie" data-movie-id="${movie.id}">
                    <img src="./icons/delete.png" alt="" width="16" height="16">
                    Delete
                  </button>
                </div>
              </div>
            </li>
          `
        )
        .join("")
    : `<div class="empty-state">No movies yet. Add your first title to start syncing.</div>`;

  container.innerHTML = `
    <div class="card-stack">
      <div class="dashboard-header">
        <div>
          <h2 class="panel-title">Your movie dashboard</h2>
          <p class="panel-copy">
            Signed in as <strong>${escapeHtml(state.user?.email ?? "")}</strong>
          </p>
        </div>
        <div class="dashboard-actions">
          <button class="ghost-button" type="button" data-action="refresh-movies" ${state.loading ? "disabled" : ""}>Refresh</button>
          <button class="secondary-button" type="button" data-action="logout">Logout</button>
        </div>
      </div>

      ${renderStatus(state)}

      <div class="grid-two">
        <section class="stats-card">
          <p class="stats-label">Total movies</p>
          <p class="stats-value">${state.movies.length}</p>
        </section>
        <section class="stats-card">
          <p class="stats-label">Watched</p>
          <p class="stats-value">${watchedCount}</p>
        </section>
      </div>

      <section class="surface">
        <div class="section-header">
          <div>
            <h3>Add a movie</h3>
            <p class="subtle-text">This list is private to your account.</p>
          </div>
        </div>

        <form id="movie-form" class="movie-form">
          <input id="movie-title" name="title" type="text" maxlength="120" placeholder="The Grand Budapest Hotel" required>
          <button class="primary-button" type="submit" ${state.loading ? "disabled" : ""}>Add Movie</button>
        </form>
      </section>

      <section class="surface">
        <div class="section-header">
          <div>
            <h3>Your list</h3>
            <p class="subtle-text">Movies are loaded from Supabase, not localStorage.</p>
          </div>
        </div>
        <ul class="movie-list">${movieItems}</ul>
      </section>
    </div>
  `;
}

function renderStatus(state) {
  if (state.error) {
    return `<div class="notice is-error">${escapeHtml(state.error)}</div>`;
  }

  if (state.message) {
    return `<div class="notice is-success">${escapeHtml(state.message)}</div>`;
  }

  return `<div class="notice is-info">Your movies sync automatically across devices after each change.</div>`;
}

export function getMovieFromState(state, movieId) {
  return state.movies.find((movie) => movie.id === movieId);
}
