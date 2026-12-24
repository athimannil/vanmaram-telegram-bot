// Logs only the message. The full error holds the word that was looked up and
// who asked for it, which must not end up in the logs.
export const logError = (what: string, error: unknown) =>
  console.error(`❌ ${what}:`, error instanceof Error ? error.message : "unknown error");
