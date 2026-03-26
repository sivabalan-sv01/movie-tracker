import { escapeHtml } from "../utils/helpers.js";

export function renderAuthView(container, state) {
  const isLogin = state.authMode === "login";
  const notice = renderNotice(state);

  container.innerHTML = `
    <div class="card-stack">
      <div class="panel-header auth-header">
        <div>
          <p class="panel-copy">${isLogin ? "Sign in to continue." : "Create your account."}</p>
        </div>
      </div>

      <div class="auth-layout">
        <section class="surface auth-card">
          <div class="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button class="tab-button ${isLogin ? "is-active" : ""}" type="button" data-auth-mode="login">
              Login
            </button>
            <button class="tab-button ${!isLogin ? "is-active" : ""}" type="button" data-auth-mode="signup">
              Sign Up
            </button>
          </div>

          ${notice}

          <form id="auth-form" class="input-grid">
            <div class="field">
              <label for="auth-email">Email</label>
              <input id="auth-email" name="email" type="email" placeholder="you@example.com" required autocomplete="email">
            </div>

            <div class="field">
              <label for="auth-password">Password</label>
              <input
                id="auth-password"
                name="password"
                type="password"
                placeholder="At least 6 characters"
                required
                minlength="6"
                autocomplete="${isLogin ? "current-password" : "new-password"}"
              >
            </div>

            <button class="primary-button" type="submit" ${state.loading ? "disabled" : ""}>
              ${state.loading ? "Please wait..." : isLogin ? "Login" : "Create account"}
            </button>
          </form>
        </section>
      </div>
    </div>
  `;
}

function renderNotice(state) {
  if (state.error) {
    return `<div class="banner is-error">${escapeHtml(state.error)}</div>`;
  }

  if (state.message) {
    return `<div class="banner is-success">${escapeHtml(state.message)}</div>`;
  }

  return "";
}
