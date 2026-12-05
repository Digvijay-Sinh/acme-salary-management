import { HrEmployee } from '../models/HrEmployee';

export const hrEmployeeRepository = {
  async findByEmail(email: string): Promise<HrEmployee | null> {
    const normalizedEmail = email.trim().toLowerCase();
    return HrEmployee.findOne({
      where: { email: normalizedEmail },
    });
  },

  async findActiveById(id: string): Promise<HrEmployee | null> {
    return HrEmployee.findOne({
      where: { id, isActive: true },
    });
  },

  async updateLastLogin(id: string, lastLoginAt: Date): Promise<void> {
    await HrEmployee.update({ lastLoginAt }, { where: { id } });
  },
};
