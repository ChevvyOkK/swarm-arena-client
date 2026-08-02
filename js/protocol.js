// Mirrors the server's serde-tagged JSON protocol (src/protocol.rs).
const Protocol = {
  join(name) {
    return JSON.stringify({ type: 'join', name });
  },

  input(targetX, targetY) {
    return JSON.stringify({ type: 'input', targetX, targetY });
  },

  parse(raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
};
