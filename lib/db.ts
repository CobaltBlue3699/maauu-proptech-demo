import Database from 'better-sqlite3';
import { districts, prices, demographics, amenities } from './seed-data';

/**
 * 以 in-memory SQLite 承載示範資料，並用「真正的 SQL 查詢」服務 3 個 tool。
 * 重點不在 DB 大小，而在展示資料層的設計方式：
 *   - schema 分表（district / price / demographic / amenity）
 *   - tool 透過參數化查詢取資料（防注入）
 * 正式版只要把連線換成 Cloud SQL (MySQL) 即可，查詢介面不變。
 *
 * 用 globalThis 做單例，避免 Next.js dev 熱重載重複建表。
 */

type DistrictRow = {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  positioning: string;
};

function build(): Database.Database {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE district (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      positioning TEXT NOT NULL
    );
    CREATE TABLE price (
      district_id TEXT NOT NULL,
      avg_price_per_ping REAL NOT NULL,
      yoy_change_pct REAL NOT NULL,
      dominant_building_age TEXT NOT NULL,
      recent_deals_json TEXT NOT NULL,
      FOREIGN KEY (district_id) REFERENCES district(id)
    );
    CREATE TABLE demographic (
      district_id TEXT NOT NULL,
      population INTEGER NOT NULL,
      age0_14 REAL NOT NULL,
      age15_64 REAL NOT NULL,
      age65plus REAL NOT NULL,
      median_age REAL NOT NULL,
      aging_index REAL NOT NULL,
      avg_household_size REAL NOT NULL,
      net_migration_per_year INTEGER NOT NULL,
      FOREIGN KEY (district_id) REFERENCES district(id)
    );
    CREATE TABLE amenity (
      district_id TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      distance_m INTEGER NOT NULL,
      FOREIGN KEY (district_id) REFERENCES district(id)
    );
  `);

  const insDistrict = db.prepare(
    `INSERT INTO district (id, name, city, lat, lng, positioning) VALUES (@id, @name, @city, @lat, @lng, @positioning)`,
  );
  for (const d of districts) insDistrict.run(d);

  const insPrice = db.prepare(
    `INSERT INTO price (district_id, avg_price_per_ping, yoy_change_pct, dominant_building_age, recent_deals_json)
     VALUES (@districtId, @avgPricePerPing, @yoyChangePct, @dominantBuildingAge, @recentDealsJson)`,
  );
  for (const p of prices) {
    insPrice.run({
      districtId: p.districtId,
      avgPricePerPing: p.avgPricePerPing,
      yoyChangePct: p.yoyChangePct,
      dominantBuildingAge: p.dominantBuildingAge,
      recentDealsJson: JSON.stringify(p.recentDeals),
    });
  }

  const insDemo = db.prepare(
    `INSERT INTO demographic (district_id, population, age0_14, age15_64, age65plus, median_age, aging_index, avg_household_size, net_migration_per_year)
     VALUES (@districtId, @population, @age0_14, @age15_64, @age65plus, @medianAge, @agingIndex, @avgHouseholdSize, @netMigrationPerYear)`,
  );
  for (const d of demographics) {
    insDemo.run({
      districtId: d.districtId,
      population: d.population,
      age0_14: d.agePct.age0_14,
      age15_64: d.agePct.age15_64,
      age65plus: d.agePct.age65plus,
      medianAge: d.medianAge,
      agingIndex: d.agingIndex,
      avgHouseholdSize: d.avgHouseholdSize,
      netMigrationPerYear: d.netMigrationPerYear,
    });
  }

  const insAmenity = db.prepare(
    `INSERT INTO amenity (district_id, category, name, lat, lng, distance_m) VALUES (@districtId, @category, @name, @lat, @lng, @distanceM)`,
  );
  for (const a of amenities) insAmenity.run(a);

  return db;
}

const g = globalThis as unknown as { __proptechDb?: Database.Database };
export const db: Database.Database = g.__proptechDb ?? (g.__proptechDb = build());

/** 用名稱模糊比對找到行政區（支援「三峽」/「三峽區」） */
export function resolveDistrict(query: string): DistrictRow | undefined {
  const q = query.trim().replace(/區$/, '');
  return db
    .prepare(`SELECT * FROM district WHERE name LIKE ? OR id LIKE ? LIMIT 1`)
    .get(`%${q}%`, `%${q.toLowerCase()}%`) as DistrictRow | undefined;
}

export function listDistrictNames(): string[] {
  return (db.prepare(`SELECT name FROM district`).all() as { name: string }[]).map((r) => r.name);
}

export type { DistrictRow };
