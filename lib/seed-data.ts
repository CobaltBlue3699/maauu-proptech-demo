/**
 * Demo 種子資料。
 *
 * 注意：以下數字為「貼近真實量級」的示範資料，非即時官方數據。
 * 正式版會改接：
 *   - 內政部實價登錄 open data（價格）
 *   - 內政部戶政司人口統計（人口/年齡）
 *   - OSM / Google Places（周邊機能）
 * 並改用排程匯入 Cloud SQL (MySQL)。Demo 階段刻意用靜態快照 + SQLite。
 */

export type District = {
  id: string;
  name: string;
  city: string;
  /** 行政區中心點，給地圖定位用 */
  lat: number;
  lng: number;
  /** 一句話定位，給 LLM 當背景脈絡 */
  positioning: string;
};

export type PriceRecord = {
  districtId: string;
  /** 平均成交單價（萬元 / 坪） */
  avgPricePerPing: number;
  /** 近一年價格變化（%） */
  yoyChangePct: number;
  /** 主流屋齡帶 */
  dominantBuildingAge: string;
  /** 示範用近期成交（簡化） */
  recentDeals: { project: string; pricePerPing: number; sizePing: number; floor: string; ageYears: number }[];
};

export type DemographicRecord = {
  districtId: string;
  population: number;
  /** 年齡分布（%）：幼年 / 青壯 / 高齡 */
  agePct: { age0_14: number; age15_64: number; age65plus: number };
  medianAge: number;
  /** 老化指數 = 65歲以上 / 0-14歲 * 100 */
  agingIndex: number;
  /** 平均每戶人數 */
  avgHouseholdSize: number;
  /** 近三年人口淨遷入（人/年，正為遷入） */
  netMigrationPerYear: number;
};

export type Amenity = {
  districtId: string;
  category: '交通' | '教育' | '醫療' | '購物' | '公園綠地';
  name: string;
  lat: number;
  lng: number;
  /** 距行政區中心約略距離（公尺） */
  distanceM: number;
};

export const districts: District[] = [
  {
    id: 'sanxia',
    name: '三峽區',
    city: '新北市',
    lat: 24.9342,
    lng: 121.3689,
    positioning: '北大特區重劃區，台北大學帶動年輕家庭聚集，新成屋為主、單價相對親民。',
  },
  {
    id: 'beitou',
    name: '北投區',
    city: '臺北市',
    lat: 25.1324,
    lng: 121.5017,
    positioning: '溫泉與成熟住宅區，生活機能完整但屋齡偏高、人口高齡化明顯。',
  },
  {
    id: 'tamsui',
    name: '淡水區',
    city: '新北市',
    lat: 25.1677,
    lng: 121.4486,
    positioning: '淡海新市鎮＋輕軌題材，重劃供給量大、通勤族與首購族聚集。',
  },
];

export const prices: PriceRecord[] = [
  {
    districtId: 'sanxia',
    avgPricePerPing: 38,
    yoyChangePct: 6.4,
    dominantBuildingAge: '0–10 年新成屋為主',
    recentDeals: [
      { project: '北大青鳥', pricePerPing: 41, sizePing: 34, floor: '11/15', ageYears: 3 },
      { project: '學成大鎮', pricePerPing: 36, sizePing: 28, floor: '6/12', ageYears: 8 },
      { project: '大學特區', pricePerPing: 39, sizePing: 45, floor: '14/20', ageYears: 1 },
    ],
  },
  {
    districtId: 'beitou',
    avgPricePerPing: 56,
    yoyChangePct: 2.1,
    dominantBuildingAge: '20–35 年中古屋為主',
    recentDeals: [
      { project: '溫泉名邸', pricePerPing: 62, sizePing: 38, floor: '7/12', ageYears: 22 },
      { project: '奇岩新社區', pricePerPing: 58, sizePing: 30, floor: '3/8', ageYears: 28 },
      { project: '泉源華廈', pricePerPing: 49, sizePing: 26, floor: '4/5', ageYears: 34 },
    ],
  },
  {
    districtId: 'tamsui',
    avgPricePerPing: 34,
    yoyChangePct: 4.8,
    dominantBuildingAge: '0–12 年重劃區新案為主',
    recentDeals: [
      { project: '輕軌首馥', pricePerPing: 36, sizePing: 32, floor: '9/14', ageYears: 4 },
      { project: '海洋都心', pricePerPing: 31, sizePing: 40, floor: '18/22', ageYears: 6 },
      { project: '濱海ONE', pricePerPing: 35, sizePing: 25, floor: '12/16', ageYears: 2 },
    ],
  },
];

export const demographics: DemographicRecord[] = [
  {
    districtId: 'sanxia',
    population: 116800,
    agePct: { age0_14: 13.8, age15_64: 71.2, age65plus: 15.0 },
    medianAge: 39.5,
    agingIndex: 108,
    avgHouseholdSize: 2.9,
    netMigrationPerYear: 1850,
  },
  {
    districtId: 'beitou',
    population: 254300,
    agePct: { age0_14: 10.6, age15_64: 67.8, age65plus: 21.6 },
    medianAge: 45.8,
    agingIndex: 204,
    avgHouseholdSize: 2.5,
    netMigrationPerYear: -620,
  },
  {
    districtId: 'tamsui',
    population: 189500,
    agePct: { age0_14: 13.1, age15_64: 72.3, age65plus: 14.6 },
    medianAge: 38.9,
    agingIndex: 111,
    avgHouseholdSize: 2.8,
    netMigrationPerYear: 2740,
  },
];

export const amenities: Amenity[] = [
  // 三峽
  { districtId: 'sanxia', category: '教育', name: '國立臺北大學', lat: 24.9419, lng: 121.3712, distanceM: 900 },
  { districtId: 'sanxia', category: '教育', name: '北大國小', lat: 24.9385, lng: 121.3735, distanceM: 620 },
  { districtId: 'sanxia', category: '醫療', name: '恩主公醫院', lat: 24.9389, lng: 121.3681, distanceM: 540 },
  { districtId: 'sanxia', category: '購物', name: 'OUTLET 三鶯', lat: 24.9486, lng: 121.3631, distanceM: 1700 },
  { districtId: 'sanxia', category: '公園綠地', name: '三峽歷史文物館綠地', lat: 24.9341, lng: 121.3705, distanceM: 300 },
  { districtId: 'sanxia', category: '交通', name: '台北大學公車站', lat: 24.9402, lng: 121.3722, distanceM: 760 },

  // 北投
  { districtId: 'beitou', category: '交通', name: '捷運北投站', lat: 25.1318, lng: 121.4985, distanceM: 320 },
  { districtId: 'beitou', category: '交通', name: '捷運新北投站', lat: 25.1370, lng: 121.5028, distanceM: 600 },
  { districtId: 'beitou', category: '醫療', name: '台北榮總（鄰近）', lat: 25.1208, lng: 121.5215, distanceM: 2200 },
  { districtId: 'beitou', category: '教育', name: '北投國小', lat: 25.1338, lng: 121.5006, distanceM: 280 },
  { districtId: 'beitou', category: '購物', name: '北投市場', lat: 25.1330, lng: 121.4998, distanceM: 230 },
  { districtId: 'beitou', category: '公園綠地', name: '北投公園', lat: 25.1357, lng: 121.5066, distanceM: 580 },

  // 淡水
  { districtId: 'tamsui', category: '交通', name: '捷運淡水站', lat: 25.1677, lng: 121.4452, distanceM: 350 },
  { districtId: 'tamsui', category: '交通', name: '淡海輕軌崁頂站', lat: 25.1856, lng: 121.4485, distanceM: 2100 },
  { districtId: 'tamsui', category: '教育', name: '淡江大學', lat: 25.1745, lng: 121.4490, distanceM: 850 },
  { districtId: 'tamsui', category: '醫療', name: '馬偕紀念醫院淡水院區', lat: 25.1815, lng: 121.4515, distanceM: 1900 },
  { districtId: 'tamsui', category: '購物', name: '淡水老街商圈', lat: 25.1690, lng: 121.4395, distanceM: 700 },
  { districtId: 'tamsui', category: '公園綠地', name: '淡水河濱公園', lat: 25.1668, lng: 121.4380, distanceM: 800 },
];
