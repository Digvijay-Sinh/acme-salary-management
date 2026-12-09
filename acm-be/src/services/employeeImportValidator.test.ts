import { describe, expect, it } from 'vitest';
import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import { validateImportRows } from './employeeImportValidator';

const CONTEXT = {
  departments: [{ id: 'dept-1', code: 'ENG', name: 'Engineering' } as Department],
  orgLevels: [{ id: 'ol-1', code: 'P3', name: 'Senior', rankOrder: 3 } as OrgLevel],
  jobGroups: [{ id: 'jg-1', code: 'SWE', name: 'Software Engineering' } as JobGroup],
  locations: [{ id: 'loc-1', country: 'India', currencyCode: 'INR', payMultiplier: '0.4500' } as Location],
  currencies: [
    { code: 'INR', name: 'Indian Rupee', symbol: '₹', usdExchangeRate: '83.500000' } as Currency,
  ],
  existingCodes: new Set(['acm-001']),
  existingEmails: new Set(['taken@acme.com']),
};

describe('validateImportRows', () => {
  it('validates valid rows, normalizes email, and defaults bonus/allowances/effectiveFrom', () => {
    const { errors, validRows } = validateImportRows(
      [
        {
          rowNumber: 2,
          values: {
            employeeCode: 'ACM-100',
            fullName: 'Aarav Mehta',
            email: 'AARAV@ACME.COM',
            department: 'engineering',
            orgLevel: 'p3',
            jobGroup: 'swe',
            location: 'india',
            currencyCode: 'inr',
            basePay: 2500000,
          },
        },
      ],
      CONTEXT
    );

    expect(errors).toEqual([]);
    expect(validRows).toHaveLength(1);
    expect(validRows[0]).toMatchObject({
      employee: {
        employeeCode: 'ACM-100',
        email: 'aarav@acme.com',
        departmentId: 'dept-1',
        orgLevelId: 'ol-1',
        jobGroupId: 'jg-1',
        locationId: 'loc-1',
        status: 'ACTIVE',
      },
      currencyCode: 'INR',
      basePay: '2500000.00',
      bonus: '0.00',
      allowances: '0.00',
    });
  });

  it('catches duplicate codes/emails within file, >2 decimals, and unknown masters', () => {
    const { errors, validRows } = validateImportRows(
      [
        {
          rowNumber: 2,
          values: {
            employeeCode: 'ACM-200',
            fullName: 'First',
            email: 'dup@acme.com',
            department: 'ENG',
            orgLevel: 'P3',
            jobGroup: 'SWE',
            location: 'India',
            currencyCode: 'INR',
            basePay: 100,
          },
        },
        {
          rowNumber: 3,
          values: {
            employeeCode: 'acm-200',
            fullName: 'Second',
            email: 'DUP@acme.com',
            department: 'ENG',
            orgLevel: 'P3',
            jobGroup: 'SWE',
            location: 'UnknownLand',
            currencyCode: 'INR',
            basePay: 100.123,
          },
        },
      ],
      CONTEXT
    );

    expect(validRows).toHaveLength(1);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rowNumber: 3, field: 'employeeCode' }),
        expect.objectContaining({ rowNumber: 3, field: 'email' }),
        expect.objectContaining({ rowNumber: 3, field: 'location' }),
        expect.objectContaining({ rowNumber: 3, field: 'basePay' }),
      ])
    );
  });
});
