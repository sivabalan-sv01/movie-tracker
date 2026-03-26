import { ADMIN_EMAIL, isSupabaseConfigured } from "./config.js";
import * as adminService from "./services/adminService.js";
import * as authService from "./services/authService.js";
import * as movieService from "./services/movieService.js";
import { renderAdminView, renderWaitingView } from "./ui/adminUI.js";
import { renderAuthView } from "./ui/authUI.js";
import { getMovieFromState, renderMovieView } from "./ui/movieUI.js";
import { getState, setState, subscribe } from "./ui/stateManager.js";
import { initializeThemeToggle } from "./ui/theme.js";
import { getErrorMessage } from "./utils/helpers.js";

const root = document.getElementById("app-root");
const appPanel = root.parentElement;

initializeThemeToggle();

subscribe((state) => {
  render(state);
});

if (!isSupabaseConfigured) {
  setState({
    view: "auth",
    error: "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY, then redeploy.",
  });
} else if (!ADMIN_EMAIL || ADMIN_EMAIL === "admin@example.com") {
  setState({
    view: "auth",
    error: "Set your real admin email in js/config.js before using the app.",
  });
} else {
  initializeApp();
}

async function initializeApp() {
  setState({ loading: true, error: null, message: null, view: "loading" });

  try {
    const session = await authService.getSession();
    await syncFromSession(session);

    authService.onAuthStateChange(async (nextSession) => {
      try {
        await syncFromSession(nextSession);
      } catch (error) {
        setState({
          loading: false,
          error: getErrorMessage(error),
        });
      }
    });
  } catch (error) {
    setState({
      loading: false,
      view: "auth",
      error: getErrorMessage(error),
    });
  }
}

async function syncFromSession(session) {
  const user = session?.user ?? null;

  setState({
    loading: true,
    session,
    user,
    error: null,
    message: null,
  });

  if (!user) {
    setState({
      loading: false,
      profile: null,
      movies: [],
      pendingUsers: [],
      approvedUsers: [],
      view: "auth",
    });
    return;
  }

  await authService.ensureProfile(user);
  const profile = await authService.getProfile(user.id);

  if (authService.isAdmin(profile, user.email)) {
    const [pendingUsers, approvedUsers] = await Promise.all([
      adminService.getPendingUsers(),
      adminService.getApprovedUsers(),
    ]);

    setState({
      loading: false,
      profile,
      pendingUsers,
      approvedUsers,
      movies: [],
      view: "admin",
    });
    return;
  }

  if (!profile.approved) {
    setState({
      loading: false,
      profile,
      movies: [],
      pendingUsers: [],
      approvedUsers: [],
      view: "pending",
      message: "You can stay signed in while you wait for the admin to approve your account.",
    });
    return;
  }

  const movies = await movieService.getMovies();
  setState({
    loading: false,
    profile,
    movies,
    pendingUsers: [],
    approvedUsers: [],
    view: "movies",
  });
}

function render(state) {
  const isAuthView = state.view === "auth";
  appPanel.classList.toggle("auth-mode", isAuthView);
  document.body.classList.toggle("auth-mode", isAuthView);

  if (state.view === "loading") {
    root.innerHTML = `
      <div class="card-stack">
        <div class="status-card">
          <h2 class="panel-title">Loading your workspace...</h2>
          <p class="panel-copy">Checking your session and syncing the latest data from Supabase.</p>
        </div>
      </div>
    `;
    return;
  }

  if (state.view === "auth") {
    renderAuthView(root, state);
    bindAuthEvents();
    return;
  }

  if (state.view === "pending") {
    renderWaitingView(root, state);
    bindGlobalEvents();
    return;
  }

  if (state.view === "admin") {
    renderAdminView(root, state);
    bindGlobalEvents();
    bindAdminEvents();
    return;
  }

  renderMovieView(root, state);
  bindGlobalEvents();
  bindMovieEvents();
}

function bindAuthEvents() {
  root.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      setState({
        authMode: button.dataset.authMode,
        error: null,
        message: null,
      });
    });
  });

  const form = document.getElementById("auth-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    setState({ loading: true, error: null, message: null });

    try {
      const state = getState();
      if (state.authMode === "signup") {
        await authService.signUp(payload);
        setState({
          loading: false,
          authMode: "login",
          message: "Account created. If email confirmation is disabled, you can log in immediately and wait for approval.",
        });
      } else {
        await authService.signIn(payload);
      }
    } catch (error) {
      setState({
        loading: false,
        error: getErrorMessage(error),
      });
    }
  });
}

function bindGlobalEvents() {
  root.querySelector('[data-action="logout"]')?.addEventListener("click", handleLogout);
  root.querySelector('[data-action="refresh-session"]')?.addEventListener("click", refreshCurrentView);
}

function bindMovieEvents() {
  document.getElementById("movie-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const title = formData.get("title");

    setState({ loading: true, error: null, message: null });

    try {
      await movieService.addMovie(title);
      const movies = await movieService.getMovies();
      setState({
        loading: false,
        movies,
        message: "Movie added successfully.",
      });
      event.currentTarget.reset();
    } catch (error) {
      setState({
        loading: false,
        error: getErrorMessage(error),
      });
    }
  });

  root.querySelector('[data-action="refresh-movies"]')?.addEventListener("click", async () => {
    setState({ loading: true, error: null, message: null });

    try {
      const movies = await movieService.getMovies();
      setState({
        loading: false,
        movies,
        message: "Movies refreshed.",
      });
    } catch (error) {
      setState({
        loading: false,
        error: getErrorMessage(error),
      });
    }
  });

  root.querySelectorAll("[data-action='toggle-movie']").forEach((button) => {
    button.addEventListener("click", async () => {
      const state = getState();
      const movie = getMovieFromState(state, button.dataset.movieId);
      if (!movie) {
        return;
      }

      setState({ loading: true, error: null, message: null });

      try {
        await movieService.updateMovieStatus(movie);
        const movies = await movieService.getMovies();
        setState({
          loading: false,
          movies,
          message: "Movie updated successfully.",
        });
      } catch (error) {
        setState({
          loading: false,
          error: getErrorMessage(error),
        });
      }
    });
  });

  root.querySelectorAll("[data-action='delete-movie']").forEach((button) => {
    button.addEventListener("click", async () => {
      setState({ loading: true, error: null, message: null });

      try {
        await movieService.deleteMovie(button.dataset.movieId);
        const movies = await movieService.getMovies();
        setState({
          loading: false,
          movies,
          message: "Movie deleted.",
        });
      } catch (error) {
        setState({
          loading: false,
          error: getErrorMessage(error),
        });
      }
    });
  });
}

function bindAdminEvents() {
  root.querySelector('[data-action="refresh-admin"]')?.addEventListener("click", async () => {
    await refreshAdminData();
  });

  root.querySelectorAll("[data-action='approve-user']").forEach((button) => {
    button.addEventListener("click", async () => {
      setState({ loading: true, error: null, message: null });

      try {
        await adminService.approveUser(button.dataset.userId);
        await refreshAdminData("User approved successfully.");
      } catch (error) {
        setState({
          loading: false,
          error: getErrorMessage(error),
        });
      }
    });
  });
}

async function refreshAdminData(message = "Admin data refreshed.") {
  setState({ loading: true, error: null, message: null });

  try {
    const [pendingUsers, approvedUsers] = await Promise.all([
      adminService.getPendingUsers(),
      adminService.getApprovedUsers(),
    ]);

    setState({
      loading: false,
      pendingUsers,
      approvedUsers,
      message,
    });
  } catch (error) {
    setState({
      loading: false,
      error: getErrorMessage(error),
    });
  }
}

async function refreshCurrentView() {
  try {
    const session = await authService.getSession();
    await syncFromSession(session);
  } catch (error) {
    setState({
      loading: false,
      error: getErrorMessage(error),
    });
  }
}

async function handleLogout() {
  setState({ loading: true, error: null, message: null });

  try {
    await authService.signOut();
  } catch (error) {
    setState({
      loading: false,
      error: getErrorMessage(error),
    });
  }
}
