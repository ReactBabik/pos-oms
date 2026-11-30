// Finance view: what each franchise sold, and the points allocated and redeemed, between two dates.
// View only. No statuses or settlement actions in this phase. Prototype sample data.
import { PRODUCT_CATALOGUE } from './loyaltyStore';

export interface ProductLine { sku: string; product: string; units: number; salesValue: number; pointsAllocated: number }

export interface FranchiseSummary {
  franchiseId: string; franchise: string; zone: string; region: string; district: string;
  unitsSold: number; salesValue: number; pointsAllocated: number; pointsRedeemed: number;
  products: ProductLine[];
}

const REGIONS: { zone: string; region: string; districts: string[] }[] = [
  { zone: 'North', region: 'Lahore', districts: ['Lahore', 'Kasur', 'Sheikhupura', 'Okara'] },
  { zone: 'North', region: 'Gujranwala', districts: ['Gujranwala', 'Sialkot', 'Hafizabad', 'Narowal'] },
  { zone: 'North', region: 'Peshawar', districts: ['Peshawar', 'Mardan', 'Charsadda', 'Swabi'] },
  { zone: 'Central', region: 'Faisalabad', districts: ['Faisalabad', 'Jhang', 'Toba Tek Singh', 'Chiniot'] },
  { zone: 'Central', region: 'Sahiwal', districts: ['Sahiwal', 'Pakpattan', 'Vehari', 'Khanewal'] },
  { zone: 'Central', region: 'Sargodha', districts: ['Sargodha', 'Khushab', 'Mandi Bahauddin', 'Bhakkar'] },
  { zone: 'South', region: 'Multan', districts: ['Multan', 'Lodhran', 'Muzaffargarh', 'Layyah'] },
  { zone: 'South', region: 'Bahawalpur', districts: ['Bahawalpur', 'Rahim Yar Khan', 'Bahawalnagar', 'Rajanpur'] },
  { zone: 'Sindh', region: 'Hyderabad', districts: ['Hyderabad', 'Mirpur Khas', 'Sanghar', 'Badin'] },
  { zone: 'Sindh', region: 'Sukkur', districts: ['Sukkur', 'Khairpur', 'Ghotki', 'Nawabshah'] },
];
export const ZONES = Array.from(new Set(REGIONS.map(r => r.zone)));
export const regionsIn = (zone: string) => REGIONS.filter(r => zone === 'all' || r.zone === zone).map(r => r.region);

const FRANCHISES = Array.from({ length: 1000 }, (_, i) => {
  const r = REGIONS[i % REGIONS.length];
  const district = r.districts[Math.floor(i / REGIONS.length) % r.districts.length];
  return { franchiseId: `FR-${String(i + 1).padStart(4, '0')}`, franchise: `Naya Savera ${district} ${Math.floor(i / 40) + 1}`, zone: r.zone, region: r.region, district };
});

const DAY = 86400000;

/** Local calendar date as yyyy-mm-dd. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Sample data covers the last 12 months up to today. */
export const dataBounds = () => {
  const today = new Date();
  return { min: isoDate(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1)), max: isoDate(today) };
};

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);

// Stable pseudo-random value in [0, 1) for a franchise, day and slot, so any date range adds up consistently.
function rand(franchise: number, day: number, slot: number) {
  let h = Math.imul(franchise + 1, 374761393) ^ Math.imul(day, 668265263) ^ Math.imul(slot + 1, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Totals per franchise for start..end (both inclusive). Franchises with no activity are left out. */
export function getFranchiseSummaries(start: string, end: string): FranchiseSummary[] {
  const { min, max } = dataBounds();
  const from = dayNumber(start < min ? min : start);
  const to = dayNumber(end > max ? max : end);
  const out: FranchiseSummary[] = [];

  FRANCHISES.forEach((f, i) => {
    const lines = new Map<string, ProductLine>();
    let pointsRedeemed = 0;
    for (let d = from; d <= to; d++) {
      if (rand(i, d, 0) < 0.12) {
        const p = PRODUCT_CATALOGUE[Math.floor(rand(i, d, 1) * PRODUCT_CATALOGUE.length)];
        const units = 1 + Math.floor(rand(i, d, 2) * 4);
        const line = lines.get(p.sku) ?? { sku: p.sku, product: p.name, units: 0, salesValue: 0, pointsAllocated: 0 };
        line.units += units;
        line.salesValue += units * p.price;
        line.pointsAllocated += Math.floor(units * p.price * 0.01);
        lines.set(p.sku, line);
      }
      if (rand(i, d, 3) < 0.012) pointsRedeemed += 50 + Math.floor(rand(i, d, 4) * 350);
    }
    if (!lines.size && !pointsRedeemed) return;
    const products = Array.from(lines.values()).sort((a, b) => b.units - a.units);
    const total = (k: 'units' | 'salesValue' | 'pointsAllocated') => products.reduce((s, l) => s + l[k], 0);
    out.push({ ...f, unitsSold: total('units'), salesValue: total('salesValue'), pointsAllocated: total('pointsAllocated'), pointsRedeemed, products });
  });
  return out;
}
