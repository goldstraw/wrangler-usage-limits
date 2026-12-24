const iso = (ms) => (ms == null ? null : new Date(ms).toISOString());

// The poller's last answer as an agent reads it: ISO times instead of the
// epoch millis the bar draws from, and no `windowMs`, which only the tick needs.
export function usageReport(latest) {
  if (!latest) return { ok: false, error: 'No usage figures fetched yet. Try again shortly.', stale: false, fetchedAt: null, windows: [] };
  return {
    ok: latest.ok,
    ...(latest.error ? { error: latest.error } : {}),
    stale: Boolean(latest.stale),
    fetchedAt: iso(latest.fetchedAt),
    windows: latest.windows.map((w) => ({ key: w.key, label: w.label, percentUsed: w.percent, resetsAt: iso(w.resetsAt) })),
  };
}

// Reads memory only, never fetches: however many agents ask, Anthropic sees no
// more requests than the sweep already makes.
export function getUsageLimitsTool(poller) {
  return {
    name: 'get_usage_limits',
    description:
      'How much of the Claude account\'s 5-hour and weekly usage limits is used (percentUsed, 0-100) '
      + 'and when each window resets. Returns the figures Agent Wrangler last fetched, without '
      + 'calling Anthropic; check fetchedAt for their age. stale: true means the latest refresh '
      + 'failed and these are older figures.',
    inputSchema: {},
    async handler() {
      const structuredContent = usageReport(poller.latest);
      return {
        content: [{ type: 'text', text: JSON.stringify(structuredContent, null, 2) }],
        structuredContent,
      };
    },
  };
}
