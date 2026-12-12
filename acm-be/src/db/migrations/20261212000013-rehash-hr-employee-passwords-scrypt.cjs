'use strict';

const { randomBytes, scrypt } = require('crypto');

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SALT_BYTES = 16;

function hashPasswordScrypt(password) {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(SALT_BYTES);
    scrypt(
      password,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(
          `$scrypt$N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt.toString('hex')}$${derivedKey.toString('hex')}`
        );
      }
    );
  });
}

module.exports = {
  async up(queryInterface) {
    const email = (process.env.SEED_HR_EMAIL ?? 'hr.manager@acme.com').trim().toLowerCase();
    const password = process.env.SEED_HR_PASSWORD ?? 'AcmeHr2026!';
    const scryptHash = await hashPasswordScrypt(password);

    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        `
        UPDATE "hrEmployees"
        SET "passwordHash" = :scryptHash,
            "updatedAt" = NOW()
        WHERE "email" = :email
          AND "deletedAt" IS NULL
          AND "passwordHash" LIKE '$2%'
        `,
        {
          replacements: { scryptHash, email },
          transaction,
        }
      );
    });
  },

  async down() {
    // One-way password hashes cannot be reverted to legacy bcrypt hashes.
  },
};
