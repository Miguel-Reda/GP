const fs = require('fs');
const path = require('path');

const migrationPath = path.resolve(__dirname, '../../../src/db/migrations/001_base_schema.js');
const migrationSource = fs.readFileSync(migrationPath, 'utf8');

describe('001_base_schema migration', () => {
  it('exports up and down handlers', () => {
    const migration = require(migrationPath);

    expect(typeof migration.up).toBe('function');
    expect(typeof migration.down).toBe('function');
  });

  it('includes the Phase 1 tables and required constraints', () => {
    expect(migrationSource).toContain('CREATE EXTENSION IF NOT EXISTS postgis');
    expect(migrationSource).toContain("geometry(Point, 4326)");
    expect(migrationSource).toContain('delivery_radius_km');
    expect(migrationSource).toContain('token_type');
    expect(migrationSource).toContain('expires_at');
    expect(migrationSource).toContain('revoked_at');
    expect(migrationSource).toContain('idempotency_keys_request_scope_unique');
    expect(migrationSource).toContain('cod_settlement_status');
    expect(migrationSource).toContain("reviews_order_id_unique");
    expect(migrationSource).toContain('consumer_addresses_location_point_gix');
    expect(migrationSource).toContain('kitchens_location_point_gix');
  });
});
