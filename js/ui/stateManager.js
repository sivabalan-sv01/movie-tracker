const state = {
  view: "loading",
  authMode: "login",
  loading: false,
  message: null,
  error: null,
  session: null,
  user: null,
  profile: null,
  movies: [],
  pendingUsers: [],
  approvedUsers: [],
};

const listeners = new Set();

export function getState() {
  return structuredClone(state);
}

export function setState(updates) {
  Object.assign(state, updates);
  listeners.forEach((listener) => listener(getState()));
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(getState());

  return () => {
    listeners.delete(listener);
  };
}
