import crypto from 'crypto';
import { Transaction } from 'sequelize';
import { closeDatabase, connectDatabase } from '../config/database';
import { computeLocalPayBand } from '../domain/payBandEngine';
import {
  Currency,
  Department,
  Employee,
  EmployeeSalaryDetail,
  JobGroup,
  Location,
  OrgLevel,
  OrgLevelPayBand,
  sequelize,
} from '../models';
import { logger } from '../utils/logger';
import { seedBaselineData } from './seedBaseline';

const EXTRA_CURRENCIES = [
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', usdExchangeRate: '152.000000' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', usdExchangeRate: '0.880000' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', usdExchangeRate: '5.100000' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', usdExchangeRate: '10.600000' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł', usdExchangeRate: '4.020000' },
] as const;

const SEED_ORG_LEVELS = [
  { code: 'L1', name: 'Associate', rankOrder: 1 },
  { code: 'L2', name: 'Specialist', rankOrder: 2 },
  { code: 'L3', name: 'Mid', rankOrder: 3 },
  { code: 'L4', name: 'Senior', rankOrder: 4 },
  { code: 'L5', name: 'Staff', rankOrder: 5 },
  { code: 'L6', name: 'Director', rankOrder: 6 },
] as const;

const SEED_JOB_GROUPS = [
  { code: 'ENG', name: 'Engineering', description: 'Software, platform, and infrastructure engineering' },
  { code: 'PROD', name: 'Product & Design', description: 'Product management, UX, and visual design' },
  { code: 'SLS', name: 'Sales & Success', description: 'Account executives, solutions, and customer success' },
  { code: 'OPS', name: 'Operations', description: 'Business operations, IT, and workplace support' },
  { code: 'GNA', name: 'People & Finance', description: 'People operations, recruiting, legal, and finance' },
] as const;

const SEED_LOCATIONS = [
  { country: 'United States', payMultiplier: '1.0000', currencyCode: 'USD', weight: 28 },
  { country: 'United Kingdom', payMultiplier: '0.9000', currencyCode: 'GBP', weight: 11 },
  { country: 'Germany', payMultiplier: '0.8800', currencyCode: 'EUR', weight: 10 },
  { country: 'India', payMultiplier: '0.3500', currencyCode: 'INR', weight: 14 },
  { country: 'Canada', payMultiplier: '0.8800', currencyCode: 'CAD', weight: 7 },
  { country: 'Australia', payMultiplier: '0.9000', currencyCode: 'AUD', weight: 5 },
  { country: 'Singapore', payMultiplier: '0.9200', currencyCode: 'SGD', weight: 4 },
  { country: 'France', payMultiplier: '0.8500', currencyCode: 'EUR', weight: 4 },
  { country: 'Netherlands', payMultiplier: '0.8700', currencyCode: 'EUR', weight: 3 },
  { country: 'Ireland', payMultiplier: '0.8900', currencyCode: 'EUR', weight: 3 },
  { country: 'Japan', payMultiplier: '0.8000', currencyCode: 'JPY', weight: 3 },
  { country: 'Switzerland', payMultiplier: '1.1200', currencyCode: 'CHF', weight: 3 },
  { country: 'Brazil', payMultiplier: '0.4500', currencyCode: 'BRL', weight: 3 },
  { country: 'Sweden', payMultiplier: '0.8600', currencyCode: 'SEK', weight: 2 },
] as const;

const BASE_USD_BANDS: Record<string, { min: number; mid: number; max: number }> = {
  L1: { min: 55000, mid: 65000, max: 75000 },
  L2: { min: 72000, mid: 86000, max: 100000 },
  L3: { min: 95000, mid: 112000, max: 130000 },
  L4: { min: 125000, mid: 147500, max: 170000 },
  L5: { min: 160000, mid: 187500, max: 215000 },
  L6: { min: 200000, mid: 235000, max: 270000 },
};

const GROUP_MULTIPLIER: Record<string, number> = {
  ENG: 1.1,
  PROD: 1.05,
  SLS: 0.95,
  OPS: 0.88,
  GNA: 0.9,
};

const DEPT_BY_GROUP: Record<string, string[]> = {
  ENG: ['ENG'],
  PROD: ['PROD', 'DES'],
  SLS: ['SLS', 'MKT'],
  OPS: ['PEOPLE', 'ENG'],
  GNA: ['PEOPLE', 'FIN'],
};

const JOB_TITLES: Record<string, Record<string, string>> = {
  ENG: {
    L1: 'Associate Software Engineer',
    L2: 'Software Engineer',
    L3: 'Backend Engineer',
    L4: 'Senior Backend Engineer',
    L5: 'Staff Platform Engineer',
    L6: 'Director of Engineering',
  },
  PROD: {
    L1: 'Associate Product Manager',
    L2: 'Product Designer',
    L3: 'Product Manager',
    L4: 'Senior Product Manager',
    L5: 'Principal Product Designer',
    L6: 'Director of Product',
  },
  SLS: {
    L1: 'Sales Development Rep',
    L2: 'Account Executive',
    L3: 'Mid-Market Account Executive',
    L4: 'Senior Account Executive',
    L5: 'Enterprise Account Director',
    L6: 'VP of Regional Sales',
  },
  OPS: {
    L1: 'Operations Coordinator',
    L2: 'Operations Specialist',
    L3: 'Systems Operations Lead',
    L4: 'Senior Operations Manager',
    L5: 'Principal Operations Architect',
    L6: 'Director of Operations',
  },
  GNA: {
    L1: 'People Coordinator',
    L2: 'Compensation Analyst',
    L3: 'Compensation Partner',
    L4: 'Senior Finance Manager',
    L5: 'Principal People Partner',
    L6: 'Director of People Operations',
  },
};

const FIRST_NAMES = [
  'Elena', 'Marcus', 'Priya', 'Aarav', 'Lucas', 'Sofia', 'Liam', 'Hana',
  'Noah', 'Mia', 'Ethan', 'Zara', 'Oliver', 'Nadia', 'Kenji', 'Clara',
  'Mateo', 'Amara', 'Daniel', 'Freya', 'Vikram', 'Chloe', 'Sebastian', 'Ananya',
  'Julian', 'Yuki', 'Gabriel', 'Nina', 'Henrik', 'Leila', 'Samuel', 'Aisha',
];

const LAST_NAMES = [
  'Rostova', 'Vance', 'Nair', 'Mehta', 'Weber', 'Lindqvist', 'Tanaka', 'Silva',
  'Dubois', 'Patel', 'OConnor', 'Sato', 'Kowalski', 'Muller', 'Johansson', 'Alvarez',
  'Chen', 'Kim', 'Singh', 'Andersson', 'Moreau', 'Rossi', 'Nakamura', 'Novak',
  'Kapoor', 'Fernandez', 'Larsson', 'Bauer', 'Costa', 'Fischer', 'Takahashi', 'Khan',
];

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T extends { weight: number }>(items: readonly T[], rand: () => number): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let target = rand() * total;
  for (const item of items) {
    target -= item.weight;
    if (target <= 0) return item;
  }
  return items[items.length - 1];
}

function formatDateOffset(baseYear: number, rand: () => number): string {
  const year = baseYear + Math.floor(rand() * 5);
  const month = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
  const day = String(1 + Math.floor(rand() * 28)).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface Seed10kOptions {
  reset?: boolean;
  targetCount?: number;
}

export interface Seed10kResult {
  skipped: boolean;
  existingCount: number;
  insertedCount: number;
  activeCount: number;
  leftCount: number;
}

async function findActiveOrRestore<T extends { restore: (opts: { transaction: Transaction }) => Promise<unknown> }>(
  findActive: () => Promise<T | null>,
  findParanoid: () => Promise<T | null>,
  createRecord: () => Promise<T>,
  transaction: Transaction
): Promise<T> {
  const active = await findActive();
  if (active) return active;

  const softDeleted = await findParanoid();
  if (softDeleted) {
    await softDeleted.restore({ transaction });
    return softDeleted;
  }

  return createRecord();
}

async function ensureMasters(transaction: Transaction) {
  await seedBaselineData(transaction);

  for (const currency of EXTRA_CURRENCIES) {
    await findActiveOrRestore(
      () => Currency.findByPk(currency.code, { transaction }),
      () => Currency.findByPk(currency.code, { paranoid: false, transaction }),
      () => Currency.create(currency, { transaction }),
      transaction
    );
  }

  const currencies = await Currency.findAll({ transaction });
  const currencyMap = new Map(currencies.map((c) => [c.code, c]));

  const departments = await Department.findAll({ transaction });
  const departmentMap = new Map(departments.map((d) => [d.code, d]));

  const orgLevelMap = new Map<string, OrgLevel>();
  for (const lvl of SEED_ORG_LEVELS) {
    const record = await findActiveOrRestore(
      () => OrgLevel.findOne({ where: { code: lvl.code }, transaction }),
      () => OrgLevel.findOne({ where: { code: lvl.code }, paranoid: false, transaction }),
      () => OrgLevel.create(lvl, { transaction }),
      transaction
    );
    orgLevelMap.set(lvl.code, record);
  }

  const jobGroupMap = new Map<string, JobGroup>();
  for (const jg of SEED_JOB_GROUPS) {
    const record = await findActiveOrRestore(
      () => JobGroup.findOne({ where: { code: jg.code }, transaction }),
      () => JobGroup.findOne({ where: { code: jg.code }, paranoid: false, transaction }),
      () => JobGroup.create(jg, { transaction }),
      transaction
    );
    jobGroupMap.set(jg.code, record);
  }

  const locationMap = new Map<string, Location>();
  for (const loc of SEED_LOCATIONS) {
    const record = await findActiveOrRestore(
      () => Location.findOne({ where: { country: loc.country }, transaction }),
      () => Location.findOne({ where: { country: loc.country }, paranoid: false, transaction }),
      () =>
        Location.create(
          { country: loc.country, payMultiplier: loc.payMultiplier, currencyCode: loc.currencyCode },
          { transaction }
        ),
      transaction
    );
    locationMap.set(loc.country, record);
  }

  const payBandMap = new Map<string, OrgLevelPayBand>();
  for (const lvl of SEED_ORG_LEVELS) {
    const orgLevel = orgLevelMap.get(lvl.code)!;
    const base = BASE_USD_BANDS[lvl.code];
    for (const jg of SEED_JOB_GROUPS) {
      const jobGroup = jobGroupMap.get(jg.code)!;
      const mult = GROUP_MULTIPLIER[jg.code] ?? 1;
      const minUsd = Math.round(base.min * mult);
      const midUsd = Math.round(base.mid * mult);
      const maxUsd = Math.round(base.max * mult);

      const band = await findActiveOrRestore(
        () =>
          OrgLevelPayBand.findOne({
            where: { orgLevelId: orgLevel.id, jobGroupId: jobGroup.id },
            transaction,
          }),
        () =>
          OrgLevelPayBand.findOne({
            where: { orgLevelId: orgLevel.id, jobGroupId: jobGroup.id },
            paranoid: false,
            transaction,
          }),
        () =>
          OrgLevelPayBand.create(
            {
              orgLevelId: orgLevel.id,
              jobGroupId: jobGroup.id,
              minBasePayUsd: minUsd.toFixed(2),
              midBasePayUsd: midUsd.toFixed(2),
              maxBasePayUsd: maxUsd.toFixed(2),
            },
            { transaction }
          ),
        transaction
      );
      payBandMap.set(`${orgLevel.id}:${jobGroup.id}`, band);
    }
  }

  return { currencyMap, departmentMap, orgLevelMap, jobGroupMap, locationMap, payBandMap };
}

export async function seed10kEmployees(options: Seed10kOptions = {}): Promise<Seed10kResult> {
  const targetCount = options.targetCount ?? 10000;
  const reset = options.reset ?? false;

  return sequelize.transaction(async (transaction) => {
    const masters = await ensureMasters(transaction);

    if (reset) {
      await sequelize.query(
        'TRUNCATE TABLE "employeeSalaryDetails", "employees" RESTART IDENTITY CASCADE;',
        { transaction }
      );
    }

    const existingCount = await Employee.count({ transaction });
    if (!reset && existingCount >= targetCount) {
      return {
        skipped: true,
        existingCount,
        insertedCount: 0,
        activeCount: await Employee.count({ where: { status: 'ACTIVE' }, transaction }),
        leftCount: await Employee.count({ where: { status: 'LEFT' }, transaction }),
      };
    }

    const toInsert = targetCount - existingCount;
    const rand = createPrng(20261208);
    const levelWeights = [
      { code: 'L1', weight: 15 },
      { code: 'L2', weight: 25 },
      { code: 'L3', weight: 28 },
      { code: 'L4', weight: 20 },
      { code: 'L5', weight: 8 },
      { code: 'L6', weight: 4 },
    ] as const;
    const groupWeights = [
      { code: 'ENG', weight: 38 },
      { code: 'SLS', weight: 22 },
      { code: 'PROD', weight: 16 },
      { code: 'OPS', weight: 14 },
      { code: 'GNA', weight: 10 },
    ] as const;

    const targetLeftCount = Math.round(toInsert * 0.0418);
    let activeInserted = 0;
    let leftInserted = 0;

    const BATCH_SIZE = 1000;
    const baseCodeNum = reset ? 10001 : 10001 + existingCount;

    for (let offset = 0; offset < toInsert; offset += BATCH_SIZE) {
      const batchLen = Math.min(BATCH_SIZE, toInsert - offset);
      const empRows: Array<Record<string, unknown>> = [];
      const salRows: Array<Record<string, unknown>> = [];

      for (let i = 0; i < batchLen; i++) {
        const seq = offset + i;
        const empId = crypto.randomUUID();
        const codeNum = baseCodeNum + seq;
        const employeeCode = `ACM-${String(codeNum).padStart(5, '0')}`;
        const firstName = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
        const lastName = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
        const fullName = `${firstName} ${lastName}`;
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${codeNum}@acme.com`;

        const locMeta = pickWeighted(SEED_LOCATIONS, rand);
        const location = masters.locationMap.get(locMeta.country)!;
        const currency = masters.currencyMap.get(location.currencyCode)!;

        const lvlMeta = pickWeighted(levelWeights, rand);
        const orgLevel = masters.orgLevelMap.get(lvlMeta.code)!;

        const grpMeta = pickWeighted(groupWeights, rand);
        const jobGroup = masters.jobGroupMap.get(grpMeta.code)!;

        const deptCandidates = DEPT_BY_GROUP[grpMeta.code];
        const deptCode = deptCandidates[Math.floor(rand() * deptCandidates.length)];
        const department = masters.departmentMap.get(deptCode)!;

        const jobTitle = JOB_TITLES[grpMeta.code]?.[lvlMeta.code] ?? 'Team Member';

        const isLeft = leftInserted < targetLeftCount && (seq % 24 === 0 || toInsert - seq <= targetLeftCount - leftInserted);
        const status = isLeft ? 'LEFT' : 'ACTIVE';
        if (isLeft) leftInserted += 1;
        else activeInserted += 1;

        const joinedAt = formatDateOffset(2020, rand);
        const leftAt = isLeft ? formatDateOffset(2025, rand) : null;

        const payBand = masters.payBandMap.get(`${orgLevel.id}:${jobGroup.id}`)!;
        const localBand = computeLocalPayBand(
          {
            minBasePayUsd: payBand.minBasePayUsd,
            midBasePayUsd: payBand.midBasePayUsd,
            maxBasePayUsd: payBand.maxBasePayUsd,
          },
          {
            payMultiplier: location.payMultiplier,
            usdExchangeRate: currency.usdExchangeRate,
          }
        );

        const bandRoll = rand();
        let basePay: number;
        if (bandRoll < 0.026) {
          basePay = Math.round(localBand.localMin * (0.82 + rand() * 0.15));
        } else if (bandRoll < 0.042) {
          basePay = Math.round(localBand.localMax * (1.03 + rand() * 0.14));
        } else {
          basePay = Math.round(localBand.localMin + rand() * (localBand.localMax - localBand.localMin));
        }

        const bonus = Math.round(basePay * (0.05 + rand() * 0.1));
        const allowances = Math.round(basePay * (0.02 + rand() * 0.04));
        const totalPay = basePay + bonus + allowances;

        empRows.push({
          id: empId,
          employeeCode,
          fullName,
          email,
          jobTitle,
          departmentId: department.id,
          orgLevelId: orgLevel.id,
          jobGroupId: jobGroup.id,
          locationId: location.id,
          status,
          joinedAt,
          leftAt,
        });

        salRows.push({
          id: crypto.randomUUID(),
          employeeId: empId,
          currencyCode: currency.code,
          basePay: basePay.toFixed(2),
          bonus: bonus.toFixed(2),
          allowances: allowances.toFixed(2),
          totalPay: totalPay.toFixed(2),
          isCurrent: true,
          effectiveFrom: joinedAt,
          effectiveTo: null,
        });
      }

      await Employee.bulkCreate(empRows as never[], { transaction, hooks: false });
      await EmployeeSalaryDetail.bulkCreate(salRows as never[], { transaction, hooks: false });
    }

    return {
      skipped: false,
      existingCount,
      insertedCount: toInsert,
      activeCount: activeInserted,
      leftCount: leftInserted,
    };
  });
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  connectDatabase()
    .then(() => seed10kEmployees({ reset }))
    .then((result) => {
      logger.info('10k employee seed completed', result);
    })
    .catch((error) => {
      logger.error('Failed to seed 10k employees', { error });
      process.exitCode = 1;
    })
    .finally(async () => {
      await closeDatabase();
    });
}
