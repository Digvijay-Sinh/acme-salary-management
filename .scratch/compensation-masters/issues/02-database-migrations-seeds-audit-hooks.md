# 02 — Database Migrations, Baseline Seeds & Transactional Audit Hooks

**What to build:** Establish the PostgreSQL schema via ordered Sequelize migrations for all 9 core/master tables and 9 immutable `*Audit` tables, provide idempotent baseline seeds for **Currencies** (including USD at `1.000000`) and **Departments**, and implement automatic transactional Sequelize audit hooks across all 9 models.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [ ] Ordered Sequelize migrations create all 9 core/master tables (`hrEmployees`, `currencies`, `departments`, `orgLevels`, `jobGroups`, `locations`, `orgLevelPayBands`, `employees`, `employeeSalaryDetails`) and 9 `*Audit` tables with primary keys, foreign keys, `NOT NULL` constraints, paranoid `deletedAt` columns, and partial unique indexes (`WHERE "deletedAt" IS NULL`) aligned with the Sequelize models so soft-deleted codes, names, and countries can be reused.
- [ ] An idempotent baseline seed populates major operating **Currencies** (with USD locked at `1.000000`) and baseline **Departments** so a fresh environment is immediately usable.
- [ ] A shared `registerAuditHooks(model, auditModel)` helper is registered on all 9 core/master models, attaching `afterCreate`, `afterUpdate`, and `afterDestroy` hooks that run inside the caller's Sequelize managed transaction (`options.transaction`), resolve `changedBy` from `requestContext` (`getUserId() ?? null`), support an optional `auditAction` override (such as `IMPORT`), and record consistent `oldValues` → `newValues` snapshots.
- [ ] Backend tests verify that `CREATE`, `UPDATE`, and `DELETE` operations automatically write immutable audit rows inside the same transaction (rolling back together on failure) with the expected `action`, `entityId`, `changedBy`, `oldValues`, and `newValues`.
