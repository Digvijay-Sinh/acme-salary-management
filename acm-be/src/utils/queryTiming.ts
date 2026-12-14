export interface RecordedQueryMetric {
  queryIndex: number;
  operation: string;
  sqlPreview: string;
  durationMs: number;
  startOffsetMs: number;
  endOffsetMs: number;
}

export interface RequestPerformanceSummary {
  totalMs: number;
  beTimeMs: number;
  dbWallTimeMs: number;
  dbTotalQueryMs: number;
  dbQueryCount: number;
  bePercent: number;
  dbPercent: number;
}

const MONITORED_ROUTE_PREFIXES = ['/api/v1/dashboard', '/api/v1/employees'] as const;
const MAX_SQL_PREVIEW_LENGTH = 160;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isMonitoredPerformanceRoute(path: string): boolean {
  const cleanPath = path.split('?')[0] ?? path;
  return MONITORED_ROUTE_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );
}

export function summarizeSql(sql: string): { operation: string; sqlPreview: string } {
  const withoutPrefix = sql.replace(/^Executed\s+\([^)]*\):\s*/i, '');
  const normalized = withoutPrefix.replace(/\s+/g, ' ').trim();
  const opMatch = /^([A-Za-z]+)/.exec(normalized);
  const operation = opMatch ? opMatch[1].toUpperCase() : 'QUERY';
  const sqlPreview =
    normalized.length > MAX_SQL_PREVIEW_LENGTH
      ? `${normalized.slice(0, MAX_SQL_PREVIEW_LENGTH)}...`
      : normalized;

  return { operation, sqlPreview };
}

export function computeMergedIntervalsDuration(
  intervals: ReadonlyArray<{ startOffsetMs: number; endOffsetMs: number }>
): number {
  if (intervals.length === 0) {
    return 0;
  }

  const sorted = [...intervals].sort((a, b) => a.startOffsetMs - b.startOffsetMs);
  let total = 0;
  let currentStart = sorted[0].startOffsetMs;
  let currentEnd = sorted[0].endOffsetMs;

  for (let i = 1; i < sorted.length; i += 1) {
    const next = sorted[i];
    if (next.startOffsetMs <= currentEnd) {
      currentEnd = Math.max(currentEnd, next.endOffsetMs);
    } else {
      total += currentEnd - currentStart;
      currentStart = next.startOffsetMs;
      currentEnd = next.endOffsetMs;
    }
  }

  total += currentEnd - currentStart;
  return total;
}

export class QueryTimingTracker {
  public readonly route: string;
  private readonly requestStartTime: number;
  private readonly queries: RecordedQueryMetric[] = [];

  constructor(route: string, requestStartTime: number = performance.now()) {
    this.route = route;
    this.requestStartTime = requestStartTime;
  }

  public recordQuery(
    sql: string,
    durationMs: number,
    now: number = performance.now()
  ): RecordedQueryMetric {
    const safeDurationMs = Math.max(0, Number.isFinite(durationMs) ? durationMs : 0);
    const endOffsetMs = Math.max(0, now - this.requestStartTime);
    const startOffsetMs = Math.max(0, endOffsetMs - safeDurationMs);
    const { operation, sqlPreview } = summarizeSql(sql);

    const metric: RecordedQueryMetric = {
      queryIndex: this.queries.length + 1,
      operation,
      sqlPreview,
      durationMs: round2(safeDurationMs),
      startOffsetMs,
      endOffsetMs,
    };

    this.queries.push(metric);
    return metric;
  }

  public getSummary(totalRequestDurationMs: number): RequestPerformanceSummary {
    const totalMs = round2(Math.max(0, totalRequestDurationMs));
    const dbTotalQueryMs = round2(
      this.queries.reduce((sum, query) => sum + query.durationMs, 0)
    );
    const rawWallTime = computeMergedIntervalsDuration(this.queries);
    const dbWallTimeMs = round2(Math.min(totalMs, rawWallTime));
    const beTimeMs = round2(Math.max(0, totalMs - dbWallTimeMs));

    const dbPercent = totalMs > 0 ? round1((dbWallTimeMs / totalMs) * 100) : 0;
    const bePercent = totalMs > 0 ? round1((beTimeMs / totalMs) * 100) : 0;

    return {
      totalMs,
      beTimeMs,
      dbWallTimeMs,
      dbTotalQueryMs,
      dbQueryCount: this.queries.length,
      bePercent,
      dbPercent,
    };
  }
}
