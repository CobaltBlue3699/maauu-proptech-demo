import { tool } from 'ai';
import { z } from 'zod';
import { db, resolveDistrict, listDistrictNames } from './db';

const districtInput = z.object({
  district: z
    .string()
    .describe('台灣的行政區名稱，例如「三峽」「北投」「淡水」。可帶或不帶「區」字。'),
});

function notFound(district: string) {
  return {
    found: false as const,
    message: `查無「${district}」的資料。目前示範資料涵蓋：${listDistrictNames().join('、')}。`,
  };
}

/** Tool 1：實價登錄／成交價 */
export const getTransactionPrices = tool({
  description:
    '查詢指定行政區的房價資訊：平均成交單價（萬元/坪）、年增率、主流屋齡，以及近期成交案例。當使用者問到價格、買得起、行情、貴不貴時使用。',
  inputSchema: districtInput,
  execute: async ({ district }) => {
    const d = resolveDistrict(district);
    if (!d) return notFound(district);
    const row = db
      .prepare(
        `SELECT avg_price_per_ping AS avgPricePerPing, yoy_change_pct AS yoyChangePct,
                dominant_building_age AS dominantBuildingAge, recent_deals_json AS recentDealsJson
         FROM price WHERE district_id = ?`,
      )
      .get(d.id) as
      | { avgPricePerPing: number; yoyChangePct: number; dominantBuildingAge: string; recentDealsJson: string }
      | undefined;
    if (!row) return notFound(district);
    return {
      found: true as const,
      district: d.name,
      city: d.city,
      avgPricePerPing: row.avgPricePerPing,
      unit: '萬元/坪',
      yoyChangePct: row.yoyChangePct,
      dominantBuildingAge: row.dominantBuildingAge,
      recentDeals: JSON.parse(row.recentDealsJson),
    };
  },
});

/** Tool 2：人口／年齡結構 */
export const getDemographics = tool({
  description:
    '查詢指定行政區的人口統計：總人口、幼年/青壯/高齡年齡分布、中位數年齡、老化指數、平均每戶人數、年淨遷入人口。當使用者問到適不適合自住/養老/養小孩、區域是否在成長、人口結構時使用。',
  inputSchema: districtInput,
  execute: async ({ district }) => {
    const d = resolveDistrict(district);
    if (!d) return notFound(district);
    const row = db
      .prepare(
        `SELECT population, age0_14 AS age0_14, age15_64 AS age15_64, age65plus AS age65plus,
                median_age AS medianAge, aging_index AS agingIndex,
                avg_household_size AS avgHouseholdSize, net_migration_per_year AS netMigrationPerYear
         FROM demographic WHERE district_id = ?`,
      )
      .get(d.id) as
      | {
          population: number;
          age0_14: number;
          age15_64: number;
          age65plus: number;
          medianAge: number;
          agingIndex: number;
          avgHouseholdSize: number;
          netMigrationPerYear: number;
        }
      | undefined;
    if (!row) return notFound(district);
    return {
      found: true as const,
      district: d.name,
      population: row.population,
      ageDistributionPct: { '0-14歲': row.age0_14, '15-64歲': row.age15_64, '65歲以上': row.age65plus },
      medianAge: row.medianAge,
      agingIndex: row.agingIndex,
      agingIndexNote: '老化指數 = 65歲以上人口 / 0-14歲人口 × 100，>100 代表高齡人口多於幼年人口',
      avgHouseholdSize: row.avgHouseholdSize,
      netMigrationPerYear: row.netMigrationPerYear,
      netMigrationNote: '正值代表淨遷入（區域在成長），負值代表淨遷出',
    };
  },
});

/** Tool 3：周邊生活機能（含座標，給地圖） */
export const getNearbyAmenities = tool({
  description:
    '查詢指定行政區的周邊生活機能：交通、教育、醫療、購物、公園綠地等設施，含名稱、類別與距中心距離。會回傳座標供地圖標示。當使用者問到生活機能、交通便利性、學區、就醫、生活圈時使用。',
  inputSchema: districtInput.extend({
    category: z
      .enum(['交通', '教育', '醫療', '購物', '公園綠地'])
      .optional()
      .describe('可選：只查特定類別的機能'),
  }),
  execute: async ({ district, category }) => {
    const d = resolveDistrict(district);
    if (!d) return notFound(district);
    const rows = (
      category
        ? db
            .prepare(
              `SELECT category, name, lat, lng, distance_m AS distanceM FROM amenity
               WHERE district_id = ? AND category = ? ORDER BY distance_m ASC`,
            )
            .all(d.id, category)
        : db
            .prepare(
              `SELECT category, name, lat, lng, distance_m AS distanceM FROM amenity
               WHERE district_id = ? ORDER BY distance_m ASC`,
            )
            .all(d.id)
    ) as { category: string; name: string; lat: number; lng: number; distanceM: number }[];

    return {
      found: true as const,
      district: d.name,
      // center 給地圖定位用
      center: { lat: d.lat, lng: d.lng },
      count: rows.length,
      amenities: rows,
    };
  },
});

export const tools = { getTransactionPrices, getDemographics, getNearbyAmenities };
