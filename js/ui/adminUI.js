import { escapeHtml, formatDate } from "../utils/helpers.js";

export function renderAdminView(container, state) {
  container.innerHTML = `
    <div class="card-stack">
      <div class="dashboard-header">
        <div>
          <h2 class="panel-title">Admin dashboard</h2>
          <p class="panel-copy">
            Signed in as admin <strong>${escapeHtml(state.user?.email ?? "")}</strong>
          </p>
        </div>
        <div class="dashboard-actions">
          <button class="ghost-button" type="button" data-action="refresh-admin" ${state.loading ? "disabled" : ""}>Refresh</button>
          <button class="secondary-button" type="button" data-action="logout">Logout</button>
        </div>
      </div>

      ${renderAdminNotice(state)}

      <div class="grid-two">
        <section class="stats-card">
          <p class="stats-label">Pending approvals</p>
          <p class="stats-value">${state.pendingUsers.length}</p>
        </section>
        <section class="stats-card">
          <p class="stats-label">Approved users</p>
          <p class="stats-value">${state.approvedUsers.length}</p>
        </section>
      </div>

      <section class="surface">
        <div class="section-header">
          <div>
            <h3>Pending users</h3>
            <p class="subtle-text">Approve new signups to unlock their private movie dashboard.</p>
          </div>
        </div>
        ${renderPendingUsers(state.pendingUsers, state.loading)}
      </section>

      <section class="surface">
        <div class="section-header">
          <div>
            <h3>Approved users</h3>
            <p class="subtle-text">Current members with access.</p>
          </div>
        </div>
        ${renderApprovedUsers(state.approvedUsers)}
      </section>
    </div>
  `;
}

export function renderWaitingView(container, state) {
  container.innerHTML = `
    <div class="card-stack waiting-card">
      <div class="status-card">
        <p class="eyebrow">Approval Pending</p>
        <h2 class="panel-title">You are signed in, but access is still locked.</h2>
        <p class="panel-copy">
          Your account <strong>${escapeHtml(state.user?.email ?? "")}</strong> is waiting for admin approval.
        </p>
        ${state.error ? `<div class="notice is-error">${escapeHtml(state.error)}</div>` : ""}
        ${state.message ? `<div class="notice is-info">${escapeHtml(state.message)}</div>` : ""}
        <div class="waiting-actions">
          <button class="ghost-button" type="button" data-action="refresh-session" ${state.loading ? "disabled" : ""}>Check Again</button>
          <button class="secondary-button" type="button" data-action="logout">Logout</button>
        </div>
      </div>
    </div>
  `;
}

function renderAdminNotice(state) {
  if (state.error) {
    return `<div class="notice is-error">${escapeHtml(state.error)}</div>`;
  }

  if (state.message) {
    return `<div class="notice is-success">${escapeHtml(state.message)}</div>`;
  }

  return `<div class="notice is-info">Only the admin account can approve users.</div>`;
}

function renderPendingUsers(users, loading) {
  if (!users.length) {
    return `<div class="empty-state">No pending users right now.</div>`;
  }

  return `
    <ul class="user-list">
      ${users
        .map(
          (user) => `
            <li class="user-card">
              <div class="user-row">
                <div>
                  <p class="user-email">${escapeHtml(user.email)}</p>
                  <div class="user-meta">
                    <span class="badge is-pending">Pending</span>
                    <span>Joined ${formatDate(user.created_at)}</span>
                  </div>
                </div>
                <div class="user-actions">
                  <button
                    class="primary-button"
                    type="button"
                    data-action="approve-user"
                    data-user-id="${user.id}"
                    ${loading ? "disabled" : ""}
                  >
                    Approve
                  </button>
                </div>
              </div>
            </li>
          `
        )
        .join("")}
    </ul>
  `;
}

function renderApprovedUsers(users) {
  if (!users.length) {
    return `<div class="empty-state">No approved users yet.</div>`;
  }

  return `
    <ul class="user-list">
      ${users
        .map(
          (user) => `
            <li class="user-card">
              <div class="user-row">
                <div>
                  <p class="user-email">${escapeHtml(user.email)}</p>
                  <div class="user-meta">
                    <span class="badge is-success">${escapeHtml(user.role)}</span>
                    <span>Joined ${formatDate(user.created_at)}</span>
                  </div>
                </div>
              </div>
            </li>
          `
        )
        .join("")}
    </ul>
  `;
}
