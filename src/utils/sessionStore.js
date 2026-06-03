const sessions = new Map();
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_CHARS = 12000;

function getHistorySize(history) {
  return history.reduce((sum, item) => sum + JSON.stringify(item).length, 0);
}

function getSession(sessionId) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, []);
  }
  return sessions.get(sessionId);
}

function trimHistory(history) {
  while (
    history.length > MAX_HISTORY_MESSAGES ||
    getHistorySize(history) > MAX_HISTORY_CHARS
  ) {
    history.shift();
  }
  return history;
}

module.exports = {
  getSession,
  trimHistory,
};
