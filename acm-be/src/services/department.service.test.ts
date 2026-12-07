import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Department } from '../models/Department';
import { departmentService } from './department.service';

const mockFindAll = vi.fn();

vi.mock('../repositories/department.repository', () => ({
  departmentRepository: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
  },
}));

describe('departmentService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists departments mapped to DTOs', async () => {
    mockFindAll.mockResolvedValue([
      {
        id: 'dept-1',
        code: 'ENG',
        name: 'Engineering',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      } as Department,
    ]);

    const result = await departmentService.listDepartments('eng', 100, 0);

    expect(mockFindAll).toHaveBeenCalledWith('eng', 100, 0);
    expect(result).toEqual([
      {
        id: 'dept-1',
        code: 'ENG',
        name: 'Engineering',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });
});
