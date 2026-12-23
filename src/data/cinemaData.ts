export interface DimCinema {
  cinemaKey: string;
  cinemaName: string;
  cityZone: string;
  hallCount: number;
  totalSeats: number;
  avgHallSeats: number;
}

export interface DimFilm {
  filmKey: string;
  canonicalTitle: string;
  genre: string;
  rating: string;
  runtimeMin: number;
  releaseWeek: number;
  baseDemandScore: number; // 0-1 relative popularity
  snackAffinity: number; // F&B spend per attendee in INR
  slotProfile: Record<SlotKey, number>; // demand multiplier by time slot
}

export type SlotKey = '10:00' | '13:00' | '16:00' | '19:00' | '21:15' | '23:30';

export interface DimTime {
  timeKey: string;
  slotKey: SlotKey;
  slotLabel: string;
  daypart: 'Off-Peak' | 'Matinee' | 'Peak' | 'Late';
  startHour: number;
  startMin: number;
  ticketPriceBase: number; // base weekday ticket price in INR
}

export interface FilmAliasRule {
  id: string;
  rawName: string;
  cinemaKey: string;
  cinemaName: string;
  canonicalFilmKey: string;
  canonicalTitle: string;
  matchMethod: 'Exact' | 'Trim/Case' | 'Fuzzy Alias' | 'Manual Rule';
  recordCount: number;
  enabled: boolean;
}

export interface RawTicketShow {
  showId: string;
  dateStr: string;
  dayLabel: string;
  dayIndex: number; // 0 Mon .. 6 Sun
  isWeekend: boolean;
  cinemaKey: string;
  hallCode: string;
  hallSeats: number;
  slotKey: SlotKey;
  startMinutesFromMidnight: number;
  rawFilmName: string;
  trueFilmKey: string;
  ticketsSold: number;
  ticketPrice: number;
  ticketRevenue: number;
}

export interface RawSnackBillBatch {
  billId: string;
  dateStr: string;
  dayIndex: number;
  cinemaKey: string;
  billMinutesFromMidnight: number;
  billTimeStr: string;
  targetShowId: string | null; // null = walk-in lobby-only purchase
  offsetFromShowMin: number; // e.g., -18 means 18 min before show
  itemSummary: string;
  snackRevenue: number;
}

export interface FactSaleRow {
  saleKey: string;
  showId: string;
  dateStr: string;
  dayLabel: string;
  isWeekend: boolean;
  cinemaKey: string;
  hallCode: string;
  hallSeats: number;
  filmKey: string; // 'UNMAPPED' if alias rule disabled
  canonicalTitle: string;
  rawFilmName: string;
  timeKey: string;
  slotKey: SlotKey;
  ticketsSold: number;
  ticketRevenue: number;
  snackRevenue: number;
  totalRevenue: number;
  occupancyPct: number;
  incomePerSeat: number;
  ticketPerSeat: number;
  snackPerSeat: number;
  snackAttachPerTicket: number;
  matchedBillCount: number;
}

export interface EtlResult {
  factSales: FactSaleRow[];
  totalSourceTicketRevenue: number;
  totalSourceSnackRevenue: number;
  totalSourceRevenue: number;
  totalModelTicketRevenue: number;
  totalModelSnackRevenue: number;
  totalModelRevenue: number;
  unmatchedSnackRevenue: number;
  unmatchedSnackBills: number;
  unmappedFilmTicketRevenue: number;
  unmappedFilmShows: number;
  ticketVariancePct: number;
  snackVariancePct: number;
  totalVariancePct: number;
  isWithinTarget: boolean; // <= 0.5%
  totalShows: number;
  totalSeatsOffered: number;
  totalTicketsSold: number;
  avgOccupancyPct: number;
  avgIncomePerSeat: number;
  sampleMatchedBills: Array<{
    billId: string;
    cinemaName: string;
    dateStr: string;
    billTimeStr: string;
    itemSummary: string;
    snackRevenue: number;
    matchedShowId: string | null;
    matchedFilm: string;
    matchedSlot: string;
    offsetMin: number | null;
    status: 'Matched' | 'Outside Window' | 'Lobby Only';
  }>;
}

// Deterministic mulberry32 PRNG
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DAYS = [
  { dateStr: '2026-12-14', dayLabel: 'Mon 14 Dec', shortLabel: 'Mon', isWeekend: false },
  { dateStr: '2026-12-15', dayLabel: 'Tue 15 Dec', shortLabel: 'Tue', isWeekend: false },
  { dateStr: '2026-12-16', dayLabel: 'Wed 16 Dec', shortLabel: 'Wed', isWeekend: false },
  { dateStr: '2026-12-17', dayLabel: 'Thu 17 Dec', shortLabel: 'Thu', isWeekend: false },
  { dateStr: '2026-12-18', dayLabel: 'Fri 18 Dec', shortLabel: 'Fri', isWeekend: true },
  { dateStr: '2026-12-19', dayLabel: 'Sat 19 Dec', shortLabel: 'Sat', isWeekend: true },
  { dateStr: '2026-12-20', dayLabel: 'Sun 20 Dec', shortLabel: 'Sun', isWeekend: true },
];

// Typical Hyderabad / Telangana multiplex ticket pricing in INR (₹)
export const DIM_TIME: DimTime[] = [
  { timeKey: 'T-1000', slotKey: '10:00', slotLabel: 'Morning (10:00)', daypart: 'Off-Peak', startHour: 10, startMin: 600, ticketPriceBase: 150 },
  { timeKey: 'T-1300', slotKey: '13:00', slotLabel: 'Matinee (13:00)', daypart: 'Matinee', startHour: 13, startMin: 780, ticketPriceBase: 195 },
  { timeKey: 'T-1600', slotKey: '16:00', slotLabel: 'Afternoon (16:00)', daypart: 'Matinee', startHour: 16, startMin: 960, ticketPriceBase: 225 },
  { timeKey: 'T-1900', slotKey: '19:00', slotLabel: 'Early Eve (19:00)', daypart: 'Peak', startHour: 19, startMin: 1140, ticketPriceBase: 295 },
  { timeKey: 'T-2115', slotKey: '21:15', slotLabel: 'Prime Eve (21:15)', daypart: 'Peak', startHour: 21, startMin: 1275, ticketPriceBase: 350 },
  { timeKey: 'T-2330', slotKey: '23:30', slotLabel: 'Late Night (23:30)', daypart: 'Late', startHour: 23, startMin: 1410, ticketPriceBase: 220 },
];

export const SLOT_MAP = new Map<SlotKey, DimTime>(DIM_TIME.map((t) => [t.slotKey, t]));

// 6 Hyderabad multiplex locations totaling exactly 45 screens/audis
export const DIM_CINEMA: DimCinema[] = [
  { cinemaKey: 'CIN-01', cinemaName: 'Banjara Hills Multiplex', cityZone: 'Banjara Hills, Hyd', hallCount: 10, totalSeats: 1640, avgHallSeats: 164 },
  { cinemaKey: 'CIN-02', cinemaName: 'Hitech City IMAX Plaza', cityZone: 'Madhapur, Hyd', hallCount: 8, totalSeats: 1280, avgHallSeats: 160 },
  { cinemaKey: 'CIN-03', cinemaName: 'Gachibowli Screens', cityZone: 'Gachibowli, Hyd', hallCount: 8, totalSeats: 1320, avgHallSeats: 165 },
  { cinemaKey: 'CIN-04', cinemaName: 'Kukatpally Cineplex', cityZone: 'KPHB, Hyd', hallCount: 7, totalSeats: 1050, avgHallSeats: 150 },
  { cinemaKey: 'CIN-05', cinemaName: 'Somajiguda Central', cityZone: 'Somajiguda, Hyd', hallCount: 6, totalSeats: 900, avgHallSeats: 150 },
  { cinemaKey: 'CIN-06', cinemaName: 'LB Nagar Pavilion', cityZone: 'LB Nagar, Hyd', hallCount: 6, totalSeats: 870, avgHallSeats: 145 },
];

// Total halls check: 10 + 8 + 8 + 7 + 6 + 6 = 45 halls
export const TOTAL_HALLS = DIM_CINEMA.reduce((acc, c) => acc + c.hallCount, 0);

// Prabhas filmography slate (Telugu multiplex & special re-release runs) with CBFC ratings & INR F&B spend per ticket
export const DIM_FILM: DimFilm[] = [
  {
    filmKey: 'FLM-01',
    canonicalTitle: 'Kalki 2898 AD',
    genre: 'Prabhas · Sci-Fi Action',
    rating: 'U/A',
    runtimeMin: 181,
    releaseWeek: 1,
    baseDemandScore: 0.94,
    snackAffinity: 185,
    slotProfile: { '10:00': 0.58, '13:00': 0.74, '16:00': 0.87, '19:00': 0.97, '21:15': 0.98, '23:30': 0.81 },
  },
  {
    filmKey: 'FLM-02',
    canonicalTitle: 'Salaar: Part 1',
    genre: 'Prabhas · Action Thriller',
    rating: 'A',
    runtimeMin: 175,
    releaseWeek: 2,
    baseDemandScore: 0.88,
    snackAffinity: 170,
    slotProfile: { '10:00': 0.45, '13:00': 0.62, '16:00': 0.79, '19:00': 0.94, '21:15': 0.95, '23:30': 0.72 },
  },
  {
    filmKey: 'FLM-03',
    canonicalTitle: 'Baahubali 2',
    genre: 'Prabhas · Epic Action',
    rating: 'U/A',
    runtimeMin: 167,
    releaseWeek: 2,
    baseDemandScore: 0.9,
    snackAffinity: 235, // Highest family popcorn, punugulu & combo spend!
    slotProfile: { '10:00': 0.84, '13:00': 0.94, '16:00': 0.91, '19:00': 0.78, '21:15': 0.34, '23:30': 0.14 },
  },
  {
    filmKey: 'FLM-04',
    canonicalTitle: 'Baahubali 1',
    genre: 'Prabhas · Epic Action',
    rating: 'U/A',
    runtimeMin: 159,
    releaseWeek: 3,
    baseDemandScore: 0.74,
    snackAffinity: 160,
    slotProfile: { '10:00': 0.48, '13:00': 0.64, '16:00': 0.73, '19:00': 0.82, '21:15': 0.76, '23:30': 0.42 },
  },
  {
    filmKey: 'FLM-05',
    canonicalTitle: 'Mirchi',
    genre: 'Prabhas · Action Drama',
    rating: 'U/A',
    runtimeMin: 155,
    releaseWeek: 4,
    baseDemandScore: 0.56,
    snackAffinity: 135,
    slotProfile: { '10:00': 0.32, '13:00': 0.45, '16:00': 0.55, '19:00': 0.62, '21:15': 0.58, '23:30': 0.29 },
  },
  {
    filmKey: 'FLM-06',
    canonicalTitle: 'Darling',
    genre: 'Prabhas · Rom-Com',
    rating: 'U',
    runtimeMin: 146,
    releaseWeek: 5,
    baseDemandScore: 0.49,
    snackAffinity: 150,
    slotProfile: { '10:00': 0.36, '13:00': 0.52, '16:00': 0.57, '19:00': 0.54, '21:15': 0.46, '23:30': 0.21 },
  },
  {
    filmKey: 'FLM-07',
    canonicalTitle: 'Radhe Shyam',
    genre: 'Prabhas · Period Romance',
    rating: 'U/A',
    runtimeMin: 138,
    releaseWeek: 7,
    baseDemandScore: 0.25,
    snackAffinity: 78,
    slotProfile: { '10:00': 0.16, '13:00': 0.22, '16:00': 0.24, '19:00': 0.27, '21:15': 0.23, '23:30': 0.12 },
  },
  {
    filmKey: 'FLM-08',
    canonicalTitle: 'Saaho',
    genre: 'Prabhas · Action Thriller',
    rating: 'U/A',
    runtimeMin: 170,
    releaseWeek: 8,
    baseDemandScore: 0.22,
    snackAffinity: 85,
    slotProfile: { '10:00': 0.12, '13:00': 0.17, '16:00': 0.19, '19:00': 0.23, '21:15': 0.21, '23:30': 0.14 },
  },
];

export const FILM_MAP = new Map<string, DimFilm>(DIM_FILM.map((f) => [f.filmKey, f]));
export const CINEMA_MAP = new Map<string, DimCinema>(DIM_CINEMA.map((c) => [c.cinemaKey, c]));

// Dirty naming variants exported by regional box-office & ticketing terminals across Hyderabad
const ALIAS_VARIANTS: Record<string, Array<{ raw: string; method: FilmAliasRule['matchMethod'] }>> = {
  'FLM-01': [
    { raw: 'Kalki 2898 AD', method: 'Exact' },
    { raw: 'KALKI 2898 AD (IMAX 3D)', method: 'Fuzzy Alias' },
    { raw: 'Kalki 2898 - Telugu', method: 'Fuzzy Alias' },
    { raw: 'kalki_2898_ad_2d', method: 'Trim/Case' },
    { raw: 'Kalki (Dolby Atmos)', method: 'Manual Rule' },
  ],
  'FLM-02': [
    { raw: 'Salaar: Part 1', method: 'Exact' },
    { raw: 'SALAAR PT 1 - CEASEFIRE', method: 'Fuzzy Alias' },
    { raw: 'Salaar (Tel 2D)', method: 'Fuzzy Alias' },
    { raw: 'Salaar Part1 - Hyd', method: 'Manual Rule' },
  ],
  'FLM-03': [
    { raw: 'Baahubali 2', method: 'Exact' },
    { raw: 'Baahubali 2: Conclusion', method: 'Fuzzy Alias' },
    { raw: 'BAAHUBALI-2 (TEL)', method: 'Fuzzy Alias' },
    { raw: 'BB2 Special Show', method: 'Manual Rule' },
  ],
  'FLM-04': [
    { raw: 'Baahubali 1', method: 'Exact' },
    { raw: 'Baahubali: The Beginning', method: 'Fuzzy Alias' },
    { raw: 'BB1 (Re-Rel Tel)', method: 'Manual Rule' },
  ],
  'FLM-05': [
    { raw: 'Mirchi', method: 'Exact' },
    { raw: 'MIRCHI (TEL 2D)', method: 'Fuzzy Alias' },
    { raw: 'Mirchi - Hyd', method: 'Manual Rule' },
  ],
  'FLM-06': [
    { raw: 'Darling', method: 'Exact' },
    { raw: 'DARLING (RE-REL)', method: 'Trim/Case' },
    { raw: 'Darling (U)', method: 'Fuzzy Alias' },
  ],
  'FLM-07': [
    { raw: 'Radhe Shyam', method: 'Exact' },
    { raw: 'RadheShyam', method: 'Manual Rule' },
    { raw: 'RADHE SHYAM (2D)', method: 'Fuzzy Alias' },
  ],
  'FLM-08': [
    { raw: 'Saaho', method: 'Exact' },
    { raw: 'SAAHO (TEL)', method: 'Trim/Case' },
    { raw: 'Saaho - Std', method: 'Manual Rule' },
  ],
};

function formatMinToTime(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Authentic Hyderabad & South Indian multiplex F&B combos
const SNACK_ITEMS = [
  'Large Popcorn Tub + 2 Cold Drinks',
  'Osmania Biscuit + Irani Chai Combo',
  'Chicken 65 Popcorn + Pepsi',
  'Masala Corn + Cheese Nachos',
  'Mirchi Bajji Bites + Filter Coffee',
  'Family Tub + 4 Drinks + Samosa',
  'Punugulu Platter + Iced Tea',
];

interface HallConfig {
  cinemaKey: string;
  hallCode: string;
  seats: number;
  scheduleBySlot: Record<SlotKey, string>;
}

function buildHallConfigs(): HallConfig[] {
  const halls: HallConfig[] = [];
  const patterns: Array<Record<SlotKey, string>> = [
    { '10:00': 'FLM-03', '13:00': 'FLM-03', '16:00': 'FLM-01', '19:00': 'FLM-01', '21:15': 'FLM-02', '23:30': 'FLM-01' },
    // Habit error: Kaveri Letters occupying prime 19:00 & 21:15
    { '10:00': 'FLM-06', '13:00': 'FLM-04', '16:00': 'FLM-02', '19:00': 'FLM-07', '21:15': 'FLM-07', '23:30': 'FLM-04' },
    // Habit error: Munnar Mist occupying prime 19:00 & 21:15
    { '10:00': 'FLM-05', '13:00': 'FLM-03', '16:00': 'FLM-01', '19:00': 'FLM-08', '21:15': 'FLM-08', '23:30': 'FLM-02' },
    { '10:00': 'FLM-03', '13:00': 'FLM-03', '16:00': 'FLM-03', '19:00': 'FLM-02', '21:15': 'FLM-01', '23:30': 'FLM-05' },
    { '10:00': 'FLM-04', '13:00': 'FLM-05', '16:00': 'FLM-06', '19:00': 'FLM-04', '21:15': 'FLM-06', '23:30': 'FLM-08' },
  ];

  let globalIdx = 0;
  for (const cinema of DIM_CINEMA) {
    for (let h = 1; h <= cinema.hallCount; h++) {
      const seatSizes = [120, 140, 150, 170, 180, 210];
      const seats = seatSizes[(globalIdx + h) % seatSizes.length];
      const pattern = patterns[(globalIdx + h - 1) % patterns.length];
      halls.push({
        cinemaKey: cinema.cinemaKey,
        hallCode: `${cinema.cinemaKey.slice(4)}-AUDI-${String(h).padStart(2, '0')}`,
        seats,
        scheduleBySlot: pattern,
      });
      globalIdx++;
    }
  }
  return halls;
}

export interface GeneratedRawDataset {
  rawShows: RawTicketShow[];
  rawSnackBills: RawSnackBillBatch[];
  initialAliasRules: FilmAliasRule[];
  totalHalls: number;
}

let cachedDataset: GeneratedRawDataset | null = null;

export function getRawDataset(): GeneratedRawDataset {
  if (cachedDataset) return cachedDataset;

  const rng = createRng(2026110); // deterministic dataset seed
  const halls = buildHallConfigs();
  const rawShows: RawTicketShow[] = [];
  const rawSnackBills: RawSnackBillBatch[] = [];
  const aliasCounter = new Map<string, { rawName: string; cinemaKey: string; filmKey: string; method: FilmAliasRule['matchMethod']; count: number }>();

  let showCounter = 1;
  let billCounter = 1;

  for (let d = 0; d < DAYS.length; d++) {
    const day = DAYS[d];
    const dayMult = day.isWeekend ? (d === 5 ? 1.18 : 1.09) : (d === 0 || d === 1 ? 0.8 : 0.88);

    for (const hall of halls) {
      const cinema = CINEMA_MAP.get(hall.cinemaKey)!;

      for (const timeDim of DIM_TIME) {
        const filmKey = hall.scheduleBySlot[timeDim.slotKey];
        const film = FILM_MAP.get(filmKey)!;
        const variants = ALIAS_VARIANTS[filmKey];

        const cinemaNum = parseInt(cinema.cinemaKey.slice(4), 10);
        const variantIdx = (cinemaNum + (rng() > 0.85 ? 1 : 0)) % variants.length;
        const chosenVariant = variants[variantIdx];

        const aliasMapKey = `${cinema.cinemaKey}|${chosenVariant.raw}`;
        const existingAlias = aliasCounter.get(aliasMapKey);
        if (existingAlias) {
          existingAlias.count += 1;
        } else {
          aliasCounter.set(aliasMapKey, {
            rawName: chosenVariant.raw,
            cinemaKey: cinema.cinemaKey,
            filmKey,
            method: chosenVariant.method,
            count: 1,
          });
        }

        const slotAffinity = film.slotProfile[timeDim.slotKey];
        const noise = 0.88 + rng() * 0.24;
        const occupancyRaw = slotAffinity * dayMult * noise;
        const occupancy = Math.max(0.09, Math.min(0.99, occupancyRaw));
        const ticketsSold = Math.max(8, Math.round(hall.seats * occupancy));
        const ticketPrice = Math.round(timeDim.ticketPriceBase * (day.isWeekend ? 1.12 : 1.0));
        const ticketRevenue = ticketsSold * ticketPrice;

        const showId = `SH-${String(showCounter++).padStart(5, '0')}`;

        rawShows.push({
          showId,
          dateStr: day.dateStr,
          dayLabel: day.dayLabel,
          dayIndex: d,
          isWeekend: day.isWeekend,
          cinemaKey: hall.cinemaKey,
          hallCode: hall.hallCode,
          hallSeats: hall.seats,
          slotKey: timeDim.slotKey,
          startMinutesFromMidnight: timeDim.startMin,
          rawFilmName: chosenVariant.raw,
          trueFilmKey: filmKey,
          ticketsSold,
          ticketPrice,
          ticketRevenue,
        });

        const totalShowSnack = ticketsSold * film.snackAffinity * (0.86 + rng() * 0.28);
        const splitA = 0.62 + rng() * 0.14;
        const batchValues = [totalShowSnack * splitA, totalShowSnack * (1 - splitA)];
        const offsets = [
          -Math.round(6 + rng() * 20),
          rng() > 0.35 ? -Math.round(27 + rng() * 14) : Math.round(2 + rng() * 14),
        ];

        for (let b = 0; b < 2; b++) {
          const offset = offsets[b];
          const rev = Math.round(batchValues[b]);
          rawSnackBills.push({
            billId: `POS-${String(billCounter++).padStart(5, '0')}`,
            dateStr: day.dateStr,
            dayIndex: d,
            cinemaKey: hall.cinemaKey,
            billMinutesFromMidnight: timeDim.startMin + offset,
            billTimeStr: formatMinToTime(timeDim.startMin + offset),
            targetShowId: showId,
            offsetFromShowMin: offset,
            itemSummary: SNACK_ITEMS[Math.floor(rng() * SNACK_ITEMS.length)],
            snackRevenue: rev,
          });
        }
      }
    }

    // Small stream of walk-in lobby-only F&B purchases (~0.20%–0.28% of total revenue)
    for (const cinema of DIM_CINEMA) {
      const lobbyTimes = [685, 865, 1045];
      for (const mins of lobbyTimes) {
        if (rng() > 0.42) continue;
        const rev = Math.round(1000 + rng() * 2100);
        rawSnackBills.push({
          billId: `POS-${String(billCounter++).padStart(5, '0')}`,
          dateStr: day.dateStr,
          dayIndex: d,
          cinemaKey: cinema.cinemaKey,
          billMinutesFromMidnight: mins,
          billTimeStr: formatMinToTime(mins),
          targetShowId: null,
          offsetFromShowMin: 999,
          itemSummary: 'Lobby Walk-In Snack Counter',
          snackRevenue: rev,
        });
      }
    }
  }

  const initialAliasRules: FilmAliasRule[] = Array.from(aliasCounter.entries())
    .map(([, item], idx) => ({
      id: `AL-${String(idx + 1).padStart(2, '0')}`,
      rawName: item.rawName,
      cinemaKey: item.cinemaKey,
      cinemaName: CINEMA_MAP.get(item.cinemaKey)!.cinemaName,
      canonicalFilmKey: item.filmKey,
      canonicalTitle: FILM_MAP.get(item.filmKey)!.canonicalTitle,
      matchMethod: item.method,
      recordCount: item.count,
      enabled: true,
    }))
    .sort((a, b) => a.canonicalTitle.localeCompare(b.canonicalTitle) || a.rawName.localeCompare(b.rawName));

  cachedDataset = {
    rawShows,
    rawSnackBills,
    initialAliasRules,
    totalHalls: halls.length,
  };

  return cachedDataset;
}

export function runEtlPipeline(
  aliasRules: FilmAliasRule[],
  beforeShowMin: number,
  afterShowMin: number
): EtlResult {
  const dataset = getRawDataset();
  const activeRuleMap = new Map<string, string>();
  for (const r of aliasRules) {
    if (r.enabled) {
      activeRuleMap.set(`${r.cinemaKey}|${r.rawName}`, r.canonicalFilmKey);
    }
  }

  const showLookup = new Map<string, RawTicketShow>(dataset.rawShows.map((s) => [s.showId, s]));
  const snackByShow = new Map<string, { revenue: number; count: number }>();

  let totalSourceSnackRevenue = 0;
  let totalModelSnackRevenue = 0;
  let unmatchedSnackRevenue = 0;
  let unmatchedSnackBills = 0;

  const sampleMatchedBills: EtlResult['sampleMatchedBills'] = [];

  for (let i = 0; i < dataset.rawSnackBills.length; i++) {
    const bill = dataset.rawSnackBills[i];
    totalSourceSnackRevenue += bill.snackRevenue;

    let status: 'Matched' | 'Outside Window' | 'Lobby Only' = 'Lobby Only';
    let matchedFilm = '—';
    let matchedSlot = '—';
    let matchedShowId: string | null = null;
    let offsetMin: number | null = null;

    if (bill.targetShowId !== null) {
      const inWindow = bill.offsetFromShowMin >= -beforeShowMin && bill.offsetFromShowMin <= afterShowMin;
      const show = showLookup.get(bill.targetShowId)!;
      if (inWindow) {
        status = 'Matched';
        matchedShowId = bill.targetShowId;
        offsetMin = bill.offsetFromShowMin;
        const resolvedFilmKey = activeRuleMap.get(`${show.cinemaKey}|${show.rawFilmName}`) || 'UNMAPPED';
        matchedFilm = resolvedFilmKey === 'UNMAPPED' ? 'Unmapped Alias' : FILM_MAP.get(resolvedFilmKey)!.canonicalTitle;
        matchedSlot = show.slotKey;

        const curr = snackByShow.get(bill.targetShowId) || { revenue: 0, count: 0 };
        curr.revenue += bill.snackRevenue;
        curr.count += 1;
        snackByShow.set(bill.targetShowId, curr);
        totalModelSnackRevenue += bill.snackRevenue;
      } else {
        status = 'Outside Window';
        unmatchedSnackRevenue += bill.snackRevenue;
        unmatchedSnackBills += 1;
        offsetMin = bill.offsetFromShowMin;
      }
    } else {
      status = 'Lobby Only';
      unmatchedSnackRevenue += bill.snackRevenue;
      unmatchedSnackBills += 1;
    }

    if (sampleMatchedBills.length < 32 && (i % 110 === 0 || status !== 'Matched')) {
      if (sampleMatchedBills.filter((s) => s.status !== 'Matched').length < 10 || status === 'Matched') {
        sampleMatchedBills.push({
          billId: bill.billId,
          cinemaName: CINEMA_MAP.get(bill.cinemaKey)!.cinemaName,
          dateStr: bill.dateStr,
          billTimeStr: bill.billTimeStr,
          itemSummary: bill.itemSummary,
          snackRevenue: bill.snackRevenue,
          matchedShowId,
          matchedFilm,
          matchedSlot,
          offsetMin,
          status,
        });
      }
    }
  }

  let totalSourceTicketRevenue = 0;
  let totalModelTicketRevenue = 0;
  let unmappedFilmTicketRevenue = 0;
  let unmappedFilmShows = 0;
  let totalSeatsOffered = 0;
  let totalTicketsSold = 0;

  const factSales: FactSaleRow[] = dataset.rawShows.map((show) => {
    totalSourceTicketRevenue += show.ticketRevenue;
    totalSeatsOffered += show.hallSeats;
    totalTicketsSold += show.ticketsSold;

    const mappedKey = activeRuleMap.get(`${show.cinemaKey}|${show.rawFilmName}`);
    const filmKey = mappedKey || 'UNMAPPED';
    const canonicalTitle = mappedKey ? FILM_MAP.get(mappedKey)!.canonicalTitle : `Unmapped: ${show.rawFilmName}`;

    if (!mappedKey) {
      unmappedFilmTicketRevenue += show.ticketRevenue;
      unmappedFilmShows += 1;
    } else {
      totalModelTicketRevenue += show.ticketRevenue;
    }

    const snackAgg = snackByShow.get(show.showId) || { revenue: 0, count: 0 };
    const snackRevenue = Math.round(snackAgg.revenue);
    const totalRevenue = show.ticketRevenue + snackRevenue;
    const timeDim = SLOT_MAP.get(show.slotKey)!;

    return {
      saleKey: `FS-${show.showId.slice(3)}`,
      showId: show.showId,
      dateStr: show.dateStr,
      dayLabel: show.dayLabel,
      isWeekend: show.isWeekend,
      cinemaKey: show.cinemaKey,
      hallCode: show.hallCode,
      hallSeats: show.hallSeats,
      filmKey,
      canonicalTitle,
      rawFilmName: show.rawFilmName,
      timeKey: timeDim.timeKey,
      slotKey: show.slotKey,
      ticketsSold: show.ticketsSold,
      ticketRevenue: show.ticketRevenue,
      snackRevenue,
      totalRevenue,
      occupancyPct: (show.ticketsSold / show.hallSeats) * 100,
      incomePerSeat: totalRevenue / show.hallSeats,
      ticketPerSeat: show.ticketRevenue / show.hallSeats,
      snackPerSeat: snackRevenue / show.hallSeats,
      snackAttachPerTicket: show.ticketsSold > 0 ? snackRevenue / show.ticketsSold : 0,
      matchedBillCount: snackAgg.count,
    };
  });

  const totalSourceRevenue = totalSourceTicketRevenue + totalSourceSnackRevenue;
  const totalModelRevenue = totalModelTicketRevenue + totalModelSnackRevenue;

  const ticketVariancePct = totalSourceTicketRevenue > 0 ? Math.abs((totalSourceTicketRevenue - totalModelTicketRevenue) / totalSourceTicketRevenue) * 100 : 0;
  const snackVariancePct = totalSourceSnackRevenue > 0 ? Math.abs((totalSourceSnackRevenue - totalModelSnackRevenue) / totalSourceSnackRevenue) * 100 : 0;
  const totalVariancePct = totalSourceRevenue > 0 ? Math.abs((totalSourceRevenue - totalModelRevenue) / totalSourceRevenue) * 100 : 0;

  return {
    factSales,
    totalSourceTicketRevenue,
    totalSourceSnackRevenue,
    totalSourceRevenue,
    totalModelTicketRevenue,
    totalModelSnackRevenue,
    totalModelRevenue,
    unmatchedSnackRevenue,
    unmatchedSnackBills,
    unmappedFilmTicketRevenue,
    unmappedFilmShows,
    ticketVariancePct,
    snackVariancePct,
    totalVariancePct,
    isWithinTarget: totalVariancePct <= 0.5,
    totalShows: factSales.length,
    totalSeatsOffered,
    totalTicketsSold,
    avgOccupancyPct: totalSeatsOffered > 0 ? (totalTicketsSold / totalSeatsOffered) * 100 : 0,
    avgIncomePerSeat: totalSeatsOffered > 0 ? (totalModelTicketRevenue + totalModelSnackRevenue) / totalSeatsOffered : 0,
    sampleMatchedBills: sampleMatchedBills.slice(0, 18),
  };
}

export function formatCurrency(val: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatCompactInr(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${sign}₹${Math.round(abs / 1e3)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(val));
}
