const KEY = "veyra.tn14.v2.session.token";

export function readToken() {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writeToken(token) {
  try {
    window.sessionStorage.setItem(KEY, token);
  } catch {
    /* storage blocked: the session simply will not survive a reload */
  }
}

export function clearToken() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}