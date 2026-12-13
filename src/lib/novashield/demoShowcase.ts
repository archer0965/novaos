export const SHOW_DEMO_DATA_KEY = "novashield:show-demo-data";
export const HAS_REAL_DATA_KEY = "novashield:has-real-data";

export interface DemoStore {
  name: string;
  category: string;
  ratingBefore: number;
  ratingAfter: number;
  newReviews: number;
  interceptedNegative: number;
  keywords: string[];
}

export const DEMO_STORES: DemoStore[] = [
  {
    name: "阿哲早餐坊",
    category: "早餐店",
    ratingBefore: 4.2,
    ratingAfter: 4.6,
    newReviews: 38,
    interceptedNegative: 6,
    keywords: ["出餐快", "蛋餅酥脆", "老闆親切"],
  },
  {
    name: "Momo美甲工作室",
    category: "美甲工作室",
    ratingBefore: 4.5,
    ratingAfter: 4.8,
    newReviews: 21,
    interceptedNegative: 3,
    keywords: ["細心", "款式多", "環境舒服"],
  },
  {
    name: "小林汽車美容",
    category: "汽車美容",
    ratingBefore: 4.0,
    ratingAfter: 4.4,
    newReviews: 17,
    interceptedNegative: 4,
    keywords: ["洗得乾淨", "價格透明", "交車準時"],
  },
];
