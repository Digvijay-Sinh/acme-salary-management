import { describe, expect, it } from 'vitest';
import {
  computeAuditChanges,
  getActionLabel,
  resolveEntityName,
} from './auditTrail.service';
import { AuditReferenceLookups } from '../types/auditTrail.types';

const LOOKUPS: AuditReferenceLookups = {
  employees: { 'emp-1': 'Priya Nair' },
  orgLevels: { 'org-1': 'P2 · Engineer', 'org-2': 'P3 · Senior Engineer' },
  jobGroups: { 'jg-1': 'Engineering & Tech' },
  departments: { 'dept-1': 'Platform' },
  locations: { 'loc-1': 'India' },
};

describe('auditTrail.service pure helpers', () => {
  describe('computeAuditChanges', () => {
    it('computes field diffs on UPDATE and ignores noisy metadata keys', () => {
      const changes = computeAuditChanges(
        {
          id: 'emp-1',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
          passwordHash: 'secret',
          orgLevelId: 'org-1',
          jobTitle: 'Engineer',
          fullName: 'Priya Nair',
        },
        {
          id: 'emp-1',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          passwordHash: 'secret2',
          orgLevelId: 'org-2',
          jobTitle: 'Senior Engineer',
          fullName: 'Priya Nair',
        },
        'UPDATE',
        'Employee',
        LOOKUPS
      );

      expect(changes).toEqual([
        {
          field: 'orgLevelId',
          label: 'Org level',
          oldValue: 'P2 · Engineer',
          newValue: 'P3 · Senior Engineer',
        },
        {
          field: 'jobTitle',
          label: 'Job title',
          oldValue: 'Engineer',
          newValue: 'Senior Engineer',
        },
      ]);
    });

    it('formats CREATE and IMPORT snapshots from newValues only', () => {
      const changes = computeAuditChanges(
        null,
        {
          id: 'emp-2',
          fullName: 'Liam OConnor',
          employeeCode: 'ACM-9042',
          deletedAt: null,
          createdAt: '2026-11-26T09:50:00Z',
        },
        'IMPORT',
        'Employee',
        LOOKUPS
      );

      expect(changes).toEqual([
        {
          field: 'fullName',
          label: 'Full name',
          oldValue: null,
          newValue: 'Liam OConnor',
        },
        {
          field: 'employeeCode',
          label: 'Employee ID',
          oldValue: null,
          newValue: 'ACM-9042',
        },
      ]);
    });

    it('preserves pre-delete snapshot on DELETE for Employee and master records', () => {
      const empDelete = computeAuditChanges(
        {
          fullName: 'Sofia Alvarez',
          status: 'ACTIVE',
          jobTitle: 'Staff Designer',
        },
        null,
        'DELETE',
        'Employee',
        LOOKUPS
      );

      expect(empDelete[0]).toEqual({
        field: 'status',
        label: 'Employment status',
        oldValue: 'Active',
        newValue: 'Left (Archived)',
      });
      expect(empDelete).toContainEqual({
        field: 'jobTitle',
        label: 'Job title',
        oldValue: 'Staff Designer',
        newValue: null,
      });

      const bandDelete = computeAuditChanges(
        { minBasePayUsd: '100000.00' },
        null,
        'DELETE',
        'OrgLevelPayBand',
        LOOKUPS
      );
      expect(bandDelete[0]).toEqual({
        field: 'deletedAt',
        label: 'Record status',
        oldValue: 'Active',
        newValue: 'Archived',
      });
    });

    it('diffs oldValues vs newValues on DELETE when newValues is present (soft-archive)', () => {
      const empLeft = computeAuditChanges(
        {
          fullName: 'Audit Employee 948282',
          email: 'audit.emp.948282@acme.com',
          jobTitle: 'Staff Engineer',
          status: 'ACTIVE',
          leftAt: null,
        },
        {
          fullName: 'Audit Employee 948282',
          email: 'audit.emp.948282@acme.com',
          jobTitle: 'Staff Engineer',
          status: 'LEFT',
          leftAt: '2026-12-08',
          jobGroup: { code: 'ENG', name: 'Engineering' },
          salaryDetails: [
            { basePay: '95000.00', totalPay: '95000.00', currencyCode: 'AUD', isCurrent: true },
            { basePay: '80000.00', totalPay: '80000.00', currencyCode: 'AUD', isCurrent: false },
          ],
        },
        'DELETE',
        'Employee',
        LOOKUPS
      );

      expect(empLeft).toEqual([
        {
          field: 'status',
          label: 'Employment status',
          oldValue: 'Active',
          newValue: 'Left (Archived)',
        },
        {
          field: 'leftAt',
          label: 'Left date',
          oldValue: null,
          newValue: '2026-12-08',
        },
        {
          field: 'salaryDetails',
          label: 'Last salary',
          oldValue: null,
          newValue: {
            basePay: '95000.00',
            totalPay: '95000.00',
            currencyCode: 'AUD',
            isCurrent: true,
          },
        },
      ]);
    });

    it('strips employeeId on employeeSalaryDetailsAudit rows', () => {
      const salaryChanges = computeAuditChanges(
        { employeeId: 'emp-1', basePay: '36400.00' },
        { employeeId: 'emp-1', basePay: '41200.00' },
        'SALARY_CHANGE',
        'Employee',
        LOOKUPS,
        'employeeSalaryDetailsAudit'
      );

      expect(salaryChanges).toEqual([
        {
          field: 'basePay',
          label: 'Base salary',
          oldValue: '36400.00',
          newValue: '41200.00',
        },
      ]);
    });
  });

  describe('resolveEntityName & getActionLabel', () => {
    it('resolves entityName from oldValues when record is deleted', () => {
      expect(
        resolveEntityName(
          'Employee',
          null,
          { fullName: 'Oliver Grant', employeeCode: 'ACM-7140' },
          'emp-del-1',
          LOOKUPS
        )
      ).toBe('Oliver Grant');

      expect(
        resolveEntityName(
          'OrgLevelPayBand',
          null,
          { jobGroupId: 'jg-1', orgLevelId: 'org-2' },
          'pb-1',
          LOOKUPS
        )
      ).toBe('Engineering & Tech · P3 · Senior Engineer');

      expect(
        resolveEntityName('Currency', { code: 'INR', name: 'Indian Rupee' }, null, 'INR')
      ).toBe('INR · Indian Rupee');
    });

    it('maps action labels accurately', () => {
      expect(getActionLabel('SALARY_CHANGE', 'Employee')).toBe('Salary change');
      expect(getActionLabel('DELETE', 'Employee')).toBe('Marked as left');
      expect(getActionLabel('DELETE', 'JobGroup')).toBe('Archived');
      expect(getActionLabel('IMPORT', 'Employee')).toBe('Bulk import');
    });
  });
});
