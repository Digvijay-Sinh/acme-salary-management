import { Department } from '../models/Department';
import { departmentRepository } from '../repositories/department.repository';
import { DepartmentDto } from '../types/department.types';
import { toIsoString } from '../utils/date';

function toDepartmentDto(department: Department): DepartmentDto {
  return {
    id: department.id,
    code: department.code,
    name: department.name,
    createdAt: toIsoString(department.createdAt),
    updatedAt: toIsoString(department.updatedAt),
  };
}

export const departmentService = {
  async listDepartments(search?: string, limit?: number, offset?: number): Promise<DepartmentDto[]> {
    const records = await departmentRepository.findAll(search, limit, offset);
    return records.map(toDepartmentDto);
  },
};
