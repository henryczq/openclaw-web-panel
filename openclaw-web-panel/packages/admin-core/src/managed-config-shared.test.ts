import { describe, expect, it } from 'vitest';
import {
  applyDefaults,
  applyManagedFields,
  deepMerge,
  getNamedAccountIds,
  mergeDefined,
} from './managed-config-shared.js';

describe('managed-config-shared', () => {
  it('applies descriptor fields and prunes empty values', () => {
    const result = applyManagedFields(
      {
        name: 'Old',
        enabled: true,
        tags: ['keep'],
        nested: { flag: true },
      },
      {
        name: '  New  ',
        enabled: false,
        tags: ['a', ' ', 'b'],
        nested: { flag: null },
      },
      {
        strings: ['name'],
        booleans: ['enabled'],
        numbers: [],
        arrays: ['tags'],
        objects: {
          nested: {
            strings: [],
            booleans: ['flag'],
            numbers: [],
            arrays: [],
            objects: {},
          },
        },
      },
    );

    expect(result).toEqual({
      name: 'New',
      enabled: false,
      tags: ['a', 'b'],
    });
  });

  it('merges nested account config without mutating base shape', () => {
    expect(deepMerge(
      { a: 1, nested: { keep: true, replace: 'old' } },
      { nested: { replace: 'new' }, b: 2 },
    )).toEqual({
      a: 1,
      b: 2,
      nested: { keep: true, replace: 'new' },
    });
  });

  it('merges only defined values in shallow patches', () => {
    expect(mergeDefined(
      { enabled: true, name: 'old' },
      { enabled: undefined, name: 'new' },
    )).toEqual({
      enabled: true,
      name: 'new',
    });
  });

  it('applies missing defaults without overwriting current values', () => {
    expect(applyDefaults(
      { enabled: false },
      { enabled: true, baseUrl: 'https://example.com' },
    )).toEqual({
      enabled: false,
      baseUrl: 'https://example.com',
    });
  });

  it('lists named account ids without default entry', () => {
    expect(getNamedAccountIds({
      accounts: {
        default: {},
        b: {},
        a: {},
      },
    })).toEqual(['a', 'b']);
  });
});
