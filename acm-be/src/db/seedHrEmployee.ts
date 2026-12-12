import { closeDatabase, connectDatabase } from '../config/database';
import { HrEmployee } from '../models';
import { logger } from '../utils/logger';
import { hashPassword } from '../utils/password';

async function seedHrEmployee(): Promise<void> {
  const email = (process.env.SEED_HR_EMAIL ?? 'hr.manager@acme.com').trim().toLowerCase();
  const fullName = (process.env.SEED_HR_NAME ?? 'Maya Lin').trim();
  const password = process.env.SEED_HR_PASSWORD ?? 'AcmeHr2026!';

  await connectDatabase();

  const existing = await HrEmployee.findOne({ where: { email } });
  if (existing) {
    logger.info('HR employee seed already exists', { email });
    return;
  }

  const passwordHash = await hashPassword(password);
  await HrEmployee.create({
    fullName,
    email,
    passwordHash,
    isActive: true,
  });

  logger.info('Seeded HR employee account', { email, fullName });
}

seedHrEmployee()
  .catch((error) => {
    logger.error('Failed to seed HR employee', { error });
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
