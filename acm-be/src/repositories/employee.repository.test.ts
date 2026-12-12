import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryTypes } from 'sequelize';

const mockQuery = vi.fn();
const mockFindAll = vi.fn();

vi.mock('../config/database', () => ({
  sequelize: {
    query: (...args: unknown[]) => mockQuery(...args),
  },
}));

vi.mock('../models/Employee', () => ({
  Employee: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
  },
}));

import { employeeRepository } from './employee.repository';

describe('employeeRepository.findDirectory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQuery
      .mockResolvedValueOnce([
        {
          activeCount: '10',
          leftCount: '2',
          allBandCount: '10',
          withinCount: '7',
          belowCount: '2',
          aboveCount: '1',
        },
      ])
      .mockResolvedValueOnce([{ id: 'emp-1' }]);
    mockFindAll.mockResolvedValue([{ id: 'emp-1' }]);
  });

  it('paginates without salary or pay-band joins when neither band filter nor salary sort is active', async () => {
    const result = await employeeRepository.findDirectory({ page: 1, pageSize: 20 });

    expect(result.summary).toEqual({
      activeCount: 10,
      leftCount: 2,
      bandCounts: { all: 10, within: 7, below: 2, above: 1 },
    });
    expect(result.employees).toEqual([{ id: 'emp-1' }]);

    const [summarySql] = mockQuery.mock.calls[0] as [string, unknown];
    expect(summarySql).toContain('CROSS JOIN LATERAL');
    expect(summarySql).toContain(`band."status" = 'WITHIN'`);

    const [pageSql, pageOpts] = mockQuery.mock.calls[1] as [
      string,
      { replacements: Record<string, unknown>; type: QueryTypes },
    ];
    expect(pageSql).not.toContain('employeeSalaryDetails');
    expect(pageSql).not.toContain('orgLevelPayBands');
    expect(pageSql).not.toContain('currencies');
    expect(pageOpts.replacements).toMatchObject({ limit: 20, offset: 0, statusFilter: 'ACTIVE' });
  });

  it('includes salary and pay-band joins in page query when band filter or salary sort is active', async () => {
    await employeeRepository.findDirectory({ band: 'BELOW', sortBy: 'salary', sortOrder: 'desc' });

    const [pageSql, pageOpts] = mockQuery.mock.calls[1] as [
      string,
      { replacements: Record<string, unknown>; type: QueryTypes },
    ];
    expect(pageSql).toContain('employeeSalaryDetails');
    expect(pageSql).toContain('orgLevelPayBands');
    expect(pageSql).toContain('band."status" = :bandFilter');
    expect(pageOpts.replacements).toMatchObject({ bandFilter: 'BELOW' });
  });
});
