import { describe, expect, it } from 'vitest';
import {
  computeMergedIntervalsDuration,
  isMonitoredPerformanceRoute,
  QueryTimingTracker,
  summarizeSql,
} from './queryTiming';

describe('queryTiming', () => {
  describe('isMonitoredPerformanceRoute', () => {
    it('matches dashboard and employees routes including subpaths and query strings', () => {
      expect(isMonitoredPerformanceRoute('/api/v1/dashboard')).toBe(true);
      expect(isMonitoredPerformanceRoute('/api/v1/dashboard?country=US')).toBe(true);
      expect(isMonitoredPerformanceRoute('/api/v1/employees')).toBe(true);
      expect(isMonitoredPerformanceRoute('/api/v1/employees/123')).toBe(true);
      expect(isMonitoredPerformanceRoute('/api/v1/employees/export?scope=all')).toBe(true);
    });

    it('does not match unrelated routes or partial prefix names', () => {
      expect(isMonitoredPerformanceRoute('/health')).toBe(false);
      expect(isMonitoredPerformanceRoute('/api/v1/auth/login')).toBe(false);
      expect(isMonitoredPerformanceRoute('/api/v1/departments')).toBe(false);
      expect(isMonitoredPerformanceRoute('/api/v1/dashboard-extra')).toBe(false);
      expect(isMonitoredPerformanceRoute('/api/v1/employees-extra')).toBe(false);
    });
  });

  describe('summarizeSql', () => {
    it('strips Sequelize prefix, normalizes whitespace, and extracts operation', () => {
      const result = summarizeSql(
        'Executed (default):   SELECT\n  "id", "fullName"\nFROM "employees"\nWHERE "status" = \'ACTIVE\';'
      );
      expect(result.operation).toBe('SELECT');
      expect(result.sqlPreview).toBe(
        'SELECT "id", "fullName" FROM "employees" WHERE "status" = \'ACTIVE\';'
      );
    });

    it('truncates long SQL statements to 160 characters with ellipsis', () => {
      const longSql = `Executed (default): WITH base_employees AS (SELECT ${'a, '.repeat(80)}b FROM employees)`;
      const result = summarizeSql(longSql);
      expect(result.operation).toBe('WITH');
      expect(result.sqlPreview.length).toBe(163);
      expect(result.sqlPreview.endsWith('...')).toBe(true);
    });
  });

  describe('computeMergedIntervalsDuration', () => {
    it('merges overlapping parallel intervals without double-counting', () => {
      const duration = computeMergedIntervalsDuration([
        { startOffsetMs: 5, endOffsetMs: 35 },
        { startOffsetMs: 5, endOffsetMs: 20 },
        { startOffsetMs: 10, endOffsetMs: 25 },
        { startOffsetMs: 40, endOffsetMs: 50 },
      ]);
      expect(duration).toBe(40);
    });
  });

  describe('QueryTimingTracker', () => {
    it('computes BE vs DB breakdown accurately for sequential and parallel queries', () => {
      const tracker = new QueryTimingTracker('/api/v1/dashboard', 1000);

      const q1 = tracker.recordQuery('Executed (default): WITH cte AS (SELECT 1)', 30, 1035);
      const q2 = tracker.recordQuery('Executed (default): SELECT * FROM "auditTrail"', 15, 1020);
      const q3 = tracker.recordQuery('Executed (default): SELECT COUNT(*) FROM "employees"', 8, 1044);

      expect(q1.queryIndex).toBe(1);
      expect(q1.operation).toBe('WITH');
      expect(q1.durationMs).toBe(30);
      expect(q2.queryIndex).toBe(2);
      expect(q3.queryIndex).toBe(3);

      const summary = tracker.getSummary(50);
      expect(summary).toEqual({
        totalMs: 50,
        beTimeMs: 12,
        dbWallTimeMs: 38,
        dbTotalQueryMs: 53,
        dbQueryCount: 3,
        bePercent: 24,
        dbPercent: 76,
      });
    });

    it('clamps dbWallTimeMs to totalMs so beTimeMs is never negative', () => {
      const tracker = new QueryTimingTracker('/api/v1/employees', 1000);
      tracker.recordQuery('Executed (default): SELECT 1', 12, 1012);

      const summary = tracker.getSummary(10);
      expect(summary.dbWallTimeMs).toBe(10);
      expect(summary.beTimeMs).toBe(0);
      expect(summary.dbTotalQueryMs).toBe(12);
    });

    it('handles requests with zero DB queries', () => {
      const tracker = new QueryTimingTracker('/api/v1/employees', 1000);
      const summary = tracker.getSummary(10);
      expect(summary).toEqual({
        totalMs: 10,
        beTimeMs: 10,
        dbWallTimeMs: 0,
        dbTotalQueryMs: 0,
        dbQueryCount: 0,
        bePercent: 100,
        dbPercent: 0,
      });
    });
  });
});
