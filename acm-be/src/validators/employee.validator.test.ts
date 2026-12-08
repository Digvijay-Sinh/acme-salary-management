import { describe, expect, it } from 'vitest';
import {
  createEmployeeValidation,
  employeeIdValidation,
  listEmployeesValidation,
  updateEmployeeValidation,
} from './employee.validator';

const VALID_UUID = '550e8400-e29b-41d4-a716-446655440001';

describe('employee.validator', () => {
  describe('createEmployeeValidation', () => {
    const validPayload = {
      employeeCode: ' ACM-8842 ',
      fullName: ' Clara Lindqvist ',
      email: ' Clara.Lindqvist@Acme.com ',
      jobTitle: ' Senior Product Designer ',
      departmentId: VALID_UUID,
      orgLevelId: VALID_UUID,
      jobGroupId: VALID_UUID,
      locationId: VALID_UUID,
      joinedAt: '2026-12-15',
      currencyCode: 'eur',
      basePay: 72000,
      bonus: 8000,
      allowances: 5000,
    };

    it('accepts a valid payload and normalizes email, currencyCode, and whitespace', () => {
      const result = createEmployeeValidation.body!.validate(validPayload);
      expect(result.error).toBeUndefined();
      expect(result.value).toMatchObject({
        employeeCode: 'ACM-8842',
        fullName: 'Clara Lindqvist',
        email: 'clara.lindqvist@acme.com',
        jobTitle: 'Senior Product Designer',
        currencyCode: 'EUR',
        basePay: 72000,
        bonus: 8000,
        allowances: 5000,
      });
    });

    it('defaults bonus and allowances to 0 when omitted', () => {
      const { bonus: _b, allowances: _a, ...withoutOptionalComp } = validPayload;
      const result = createEmployeeValidation.body!.validate(withoutOptionalComp);
      expect(result.error).toBeUndefined();
      expect(result.value.bonus).toBe(0);
      expect(result.value.allowances).toBe(0);
    });

    it('rejects negative basePay, bonus, or allowances', () => {
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, basePay: -1 }).error
      ).toBeDefined();
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, bonus: -100 }).error
      ).toBeDefined();
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, allowances: -0.01 }).error
      ).toBeDefined();
    });

    it('rejects invalid currencyCode, invalid UUIDs, and invalid joinedAt dates', () => {
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, currencyCode: 'EURO' }).error
      ).toBeDefined();
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, departmentId: 'not-a-uuid' }).error
      ).toBeDefined();
      expect(
        createEmployeeValidation.body!.validate({ ...validPayload, joinedAt: '2026-02-30' }).error
      ).toBeDefined();
    });
  });

  describe('updateEmployeeValidation', () => {
    it('requires at least one field in body', () => {
      const result = updateEmployeeValidation.body!.validate({});
      expect(result.error).toBeDefined();
    });

    it('accepts partial updates and rejects negative pay', () => {
      expect(
        updateEmployeeValidation.body!.validate({ fullName: 'Updated Name' }).error
      ).toBeUndefined();
      expect(
        updateEmployeeValidation.body!.validate({ basePay: -50 }).error
      ).toBeDefined();
    });
  });

  describe('listEmployeesValidation & employeeIdValidation', () => {
    it('applies pagination defaults and validates directory query filters', () => {
      const result = listEmployeesValidation.query!.validate({});
      expect(result.error).toBeUndefined();
      expect(result.value).toEqual({
        status: 'ACTIVE',
        sortBy: 'createdAt',
        page: 1,
        pageSize: 25,
      });

      const validFull = listEmployeesValidation.query!.validate({
        search: '  elena  ',
        country: 'Germany',
        department: 'ENG',
        level: 'L4',
        band: 'below',
        status: 'all',
        sortBy: 'salary',
        sortOrder: 'desc',
        page: 2,
        pageSize: 50,
      });
      expect(validFull.error).toBeUndefined();
      expect(validFull.value).toEqual({
        search: 'elena',
        country: 'Germany',
        department: 'ENG',
        level: 'L4',
        band: 'BELOW',
        status: 'ALL',
        sortBy: 'salary',
        sortOrder: 'desc',
        page: 2,
        pageSize: 50,
      });

      expect(
        listEmployeesValidation.query!.validate({ status: 'UNKNOWN' }).error
      ).toBeDefined();
      expect(
        listEmployeesValidation.query!.validate({ band: 'INVALID' }).error
      ).toBeDefined();
      expect(
        listEmployeesValidation.query!.validate({ pageSize: 200 }).error
      ).toBeDefined();
    });

    it('validates UUID id param', () => {
      expect(employeeIdValidation.params!.validate({ id: VALID_UUID }).error).toBeUndefined();
      expect(employeeIdValidation.params!.validate({ id: 'bad-id' }).error).toBeDefined();
    });
  });
});
