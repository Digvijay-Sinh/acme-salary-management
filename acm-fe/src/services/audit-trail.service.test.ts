import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  auditTrailService,
  buildAuditCsv,
  buildAuditTrailApiQueryString,
  DEFAULT_AUDIT_TRAIL_QUERY,
  formatAuditChangeValue,
  formatAuditRecordTypeLabel,
  parseAuditTrailQueryFromSearchParams,
  serializeAuditTrailQueryToSearchParams,
  type AuditTrailItem,
} from './audit-trail.service';

const mockApiFetch = vi.fn();

vi.mock('@/lib/api-client', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe('audit-trail.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('URL query helpers', () => {
    it('parses defaults and sanitizes invalid searchParams', () => {
      const parsed = parseAuditTrailQueryFromSearchParams(
        new URLSearchParams('recordType=Invalid&action=BAD&days=999&page=-2&sortBy=nope&sortOrder=sideways')
      );

      expect(parsed).toEqual(DEFAULT_AUDIT_TRAIL_QUERY);
    });

    it('parses valid query params including entityId, recordType, action, days, and sort', () => {
      const parsed = parseAuditTrailQueryFromSearchParams(
        new URLSearchParams('search=Priya&recordType=Employee&action=SALARY_CHANGE&days=30&entityId=emp-1&sortBy=entity&sortOrder=asc&page=2')
      );

      expect(parsed).toEqual({
        search: 'Priya',
        recordType: 'Employee',
        action: 'SALARY_CHANGE',
        changedBy: 'all',
        entityId: 'emp-1',
        days: '30',
        from: '',
        to: '',
        sortBy: 'entity',
        sortOrder: 'asc',
        page: 2,
        pageSize: 8,
      });
    });

    it('serializes only non-default URL search params and full API query strings', () => {
      const urlParams = serializeAuditTrailQueryToSearchParams({
        ...DEFAULT_AUDIT_TRAIL_QUERY,
        recordType: 'OrgLevelPayBand',
        page: 3,
      });
      expect(urlParams.toString()).toBe('recordType=OrgLevelPayBand&page=3');

      const apiQs = buildAuditTrailApiQueryString({
        ...DEFAULT_AUDIT_TRAIL_QUERY,
        search: 'Priya',
        recordType: 'Employee',
        action: 'SALARY_CHANGE',
        days: '7',
      });
      expect(apiQs).toContain('search=Priya');
      expect(apiQs).toContain('recordType=Employee');
      expect(apiQs).toContain('action=SALARY_CHANGE');
      expect(apiQs).toContain('days=7');
      expect(apiQs).toContain('page=1');
      expect(apiQs).toContain('pageSize=8');
    });
  });

  describe('formatters and CSV export', () => {
    it('formats record type labels and change values', () => {
      expect(formatAuditRecordTypeLabel('OrgLevelPayBand')).toBe('Pay scale');
      expect(formatAuditRecordTypeLabel('Employee')).toBe('Employee');
      expect(formatAuditChangeValue(null)).toBe('—');
      expect(formatAuditChangeValue('41200')).toBe('41200');
    });

    it('builds RFC-4180 escaped CSV from audit items', () => {
      const items: AuditTrailItem[] = [
        {
          auditId: 'aud-1',
          entityId: 'emp-1',
          recordType: 'Employee',
          entityName: 'Priya, Nair',
          action: 'SALARY_CHANGE',
          actionLabel: 'Salary change',
          changes: [
            { field: 'basePay', label: 'Base salary', oldValue: '36400', newValue: '41200' },
          ],
          changedBy: 'hr-1',
          actorName: 'Maya Lin',
          actorEmail: 'maya.lin@acme.com',
          changedAt: '2026-12-03T14:20:00.000Z',
          oldValues: null,
          newValues: null,
        },
      ];

      const csv = buildAuditCsv(items);
      expect(csv).toContain('Timestamp,Entity,Entity Type,Entity ID,Action,Changes,Changed By');
      expect(csv).toContain('"Priya, Nair"');
      expect(csv).toContain('Base salary: 36400 -> 41200');
      expect(csv).toContain('Maya Lin');
    });
  });

  describe('API methods', () => {
    it('calls list, getFilters, and getTimeline endpoints', async () => {
      mockApiFetch.mockResolvedValue({ ok: true });

      await auditTrailService.list(DEFAULT_AUDIT_TRAIL_QUERY);
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/audit-trail?sortBy=changedAt&sortOrder=desc&page=1&pageSize=8',
        expect.any(Object)
      );

      await auditTrailService.getFilters();
      expect(mockApiFetch).toHaveBeenCalledWith('/audit-trail/filters', expect.any(Object));

      await auditTrailService.getTimeline('Employee', 'emp-1', 'asc');
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/audit-trail/timeline/Employee/emp-1?sortOrder=asc',
        expect.any(Object)
      );
    });
  });
});
