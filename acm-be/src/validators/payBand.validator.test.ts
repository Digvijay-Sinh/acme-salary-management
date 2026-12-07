import { describe, expect, it } from 'vitest';
import {
  createPayBandValidation,
  listPayBandsValidation,
  payBandIdValidation,
  updatePayBandValidation,
} from './payBand.validator';

const ORG_LEVEL_ID = '550e8400-e29b-41d4-a716-446655440001';
const JOB_GROUP_ID = '550e8400-e29b-41d4-a716-446655440002';

describe('payBand.validator', () => {
  describe('createPayBandValidation', () => {
    it('accepts valid ordered pay band ranges including flat bands', () => {
      const result = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: 100000,
          midBasePayUsd: 100000,
          maxBasePayUsd: 100000,
        },
        createPayBandValidation.options
      );

      expect(result.error).toBeUndefined();
      expect(result.value).toEqual({
        orgLevelId: ORG_LEVEL_ID,
        jobGroupId: JOB_GROUP_ID,
        minBasePayUsd: 100000,
        midBasePayUsd: 100000,
        maxBasePayUsd: 100000,
      });
    });

    it('rejects negative values and out-of-order ranges', () => {
      const negative = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: -1,
          midBasePayUsd: 100,
          maxBasePayUsd: 200,
        },
        createPayBandValidation.options
      );
      expect(negative.error).toBeDefined();

      const minGtMid = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: 150,
          midBasePayUsd: 120,
          maxBasePayUsd: 200,
        },
        createPayBandValidation.options
      );
      expect(minGtMid.error).toBeDefined();

      const midGtMax = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: 100,
          midBasePayUsd: 220,
          maxBasePayUsd: 200,
        },
        createPayBandValidation.options
      );
      expect(midGtMax.error).toBeDefined();
    });

    it('rejects unknown fields and more than 2 decimal places', () => {
      const unknown = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: 100,
          midBasePayUsd: 150,
          maxBasePayUsd: 200,
          extraField: 'nope',
        },
        createPayBandValidation.options
      );
      expect(unknown.error).toBeDefined();

      const tooManyDecimals = createPayBandValidation.body!.validate(
        {
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          minBasePayUsd: 100.123,
          midBasePayUsd: 150,
          maxBasePayUsd: 200,
        },
        createPayBandValidation.options
      );
      expect(tooManyDecimals.error).toBeDefined();
    });
  });

  describe('updatePayBandValidation', () => {
    it('requires at least one field and rejects immutable keys', () => {
      const empty = updatePayBandValidation.body!.validate({}, updatePayBandValidation.options);
      expect(empty.error).toBeDefined();

      const immutable = updatePayBandValidation.body!.validate(
        { orgLevelId: ORG_LEVEL_ID, minBasePayUsd: 110000 },
        updatePayBandValidation.options
      );
      expect(immutable.error).toBeDefined();

      const valid = updatePayBandValidation.body!.validate(
        { midBasePayUsd: 130000 },
        updatePayBandValidation.options
      );
      expect(valid.error).toBeUndefined();
    });
  });

  describe('listPayBandsValidation & payBandIdValidation', () => {
    it('applies pagination defaults and validates optional UUID filters', () => {
      const valid = listPayBandsValidation.query!.validate(
        { orgLevelId: ORG_LEVEL_ID },
        listPayBandsValidation.options
      );
      expect(valid.error).toBeUndefined();
      expect(valid.value).toEqual({
        orgLevelId: ORG_LEVEL_ID,
        limit: 100,
        offset: 0,
      });

      const invalidId = payBandIdValidation.params!.validate(
        { id: 'not-a-uuid' },
        payBandIdValidation.options
      );
      expect(invalidId.error).toBeDefined();
    });
  });
});
