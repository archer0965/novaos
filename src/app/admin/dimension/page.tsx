import { notFound } from "next/navigation";

/** 拓維空間已從主站隱藏，直接造訪此路徑不顯示內容。 */
export default function AdminDimensionPage() {
  notFound();
}
