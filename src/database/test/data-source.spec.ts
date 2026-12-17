import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataSourceOptions } from 'typeorm';

type PostgresOptions = Extract<DataSourceOptions, { type: 'postgres' }>;

const originalEnv = { ...process.env };

describe('Database configuration (DataSource)', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('keeps synchronize disabled and disables SSL when DB_SSL is not true', async () => {
    process.env.DB_SSL = 'false';
    const { AppDataSource } = await import('../data-source.js');
    const options = AppDataSource.options as PostgresOptions;

    expect(options.synchronize).toBe(false);
    expect(options.type).toBe('postgres');
    expect(options.ssl).toBe(false);
  });

  it('enables SSL with rejectUnauthorized: false when DB_SSL is true', async () => {
    process.env.DB_SSL = 'true';
    const { AppDataSource } = await import('../data-source.js');
    const options = AppDataSource.options as PostgresOptions;

    expect(options.synchronize).toBe(false);
    expect(options.ssl).toEqual({ rejectUnauthorized: false });
  });
});
