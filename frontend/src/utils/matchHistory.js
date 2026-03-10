const MATCH_HISTORY_KEY = "fdg_match_history";

export const getMatchHistory = () => {
  try {
    const raw = localStorage.getItem(MATCH_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveMatchHistory = (match) => {
  try {
    const history = getMatchHistory();
    const next = [match, ...history].slice(0, 50);
    localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
};

export const clearMatchHistory = () => {
  try {
    localStorage.removeItem(MATCH_HISTORY_KEY);
  } catch {
    // ignore
  }
};
