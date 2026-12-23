import { resolveCountyRecordsUrl } from "./api";

// Texas county -> CountyRecords.com halFILE database code.
// Derived from indio-scrapers/utils/scraper/scraper/data/county_sources.json.
const COUNTYRECORDS_LANDING = "https://www.countyrecords.com/scripts/hfweb.aspx";

const COUNTYRECORDS_DB_BY_COUNTY: Readonly<Record<string, string>> = {
  anderson: "ADRTP",
  andrews: "ANDTP",
  angelina: "ANGAC",
  aransas: "ARATP",
  archer: "ETCAC",
  atascosa: "ATATP",
  austin: "TLATP",
  bandera: "BANTP",
  bastrop: "BASTP",
  baylor: "BAYTP",
  bee: "BEETP",
  bell: "BLLMP",
  bexar: "BXRMP",
  borden: "BORTP",
  bosque: "MATPR",
  bowie: "BOWTP",
  brazoria: "BRATP",
  brazos: "BRZTP",
  brewster: "BRWTP",
  brooks: "BROTP",
  burleson: "BURTP",
  burnet: "BRNTP",
  caldwell: "CALTP",
  calhoun: "CCHTP",
  callahan: "CLHTP",
  cameron: "CMRMP",
  camp: "CMPTP",
  carson: "CARTP",
  cass: "LSTCC",
  chambers: "CHBTP",
  cherokee: "CTCPR",
  clay: "USTCP",
  cochran: "COCTP",
  coke: "CCCPR",
  coleman: "CLMTP",
  collin: "CLNMP",
  colorado: "COLTP",
  comal: "CMLMP",
  concho: "CNCPR",
  cooke: "COOTP",
  crane: "CRATP",
  crockett: "CROTP",
  crosby: "CRSTP",
  culberson: "CULPR",
  dallas: "DLSMP",
  dawson: "DAWTP",
  deafsmith: "DSCTP",
  denton: "DENTP",
  dewitt: "DEWTP",
  dimmit: "DIMTP",
  duval: "DUVTP",
  eastland: "EASTP",
  ector: "ECTTP",
  edwards: "EDWPR",
  ellis: "ELSMP",
  elpaso: "EPOMP",
  erath: "CTAEC",
  fayette: "FAYTP",
  fisher: "HOMFC",
  foard: "FOATP",
  fortbend: "FTBTP",
  franklin: "FRKTP",
  freestone: "HTAPR",
  frio: "WAGPR",
  gaines: "GAITP",
  galveston: "GALTP",
  garza: "GARTP",
  glasscock: "GLSTP",
  goliad: "GCRLR",
  gonzales: "GONTI",
  gray: "GRYTP",
  grayson: "GYSMP",
  gregg: "CTCTP",
  grimes: "GRITP",
  guadalupe: "GUATP",
  hansford: "HANTP",
  hardeman: "HDMTP",
  hardin: "HRDTP",
  harris: "HRSMP",
  harrison: "HARTP",
  haskell: "HASTP",
  hays: "HYSMP",
  hemphill: "HEMTI",
  henderson: "TVTPT",
  hidalgo: "HDOMP",
  hill: "HILTP",
  hockley: "HOCTP",
  hood: "HOOTP",
  hopkins: "HPKTP",
  houston: "HOUTP",
  howard: "HWDTP",
  hudspeth: "HUDTP",
  hunt: "HNTMP",
  hutchinson: "HUTTP",
  irion: "IRNTP",
  jack: "JCTPR",
  jackson: "MCDLR",
  jasper: "GSAJC",
  jeffdavis: "JDCTP",
  jefferson: "JEFTP",
  jimhogg: "JHCTP",
  jimwells: "JIMTP",
  johnson: "JOHTP",
  jones: "HOMJC",
  karnes: "KRNTP",
  kaufman: "KFMMP",
  kendall: "KENTP",
  kenedy: "KNDTP",
  kent: "KNTTP",
  kerr: "KERTP",
  kimble: "KIMTP",
  king: "KNGTP",
  kleberg: "KLETP",
  knox: "KCAPR",
  lamar: "LAMTP",
  lasalle: "LASTP",
  lavaca: "LAVTP",
  lee: "LEETP",
  leon: "LCAPR",
  liberty: "LIBTP",
  limestone: "LIMTP",
  lipscomb: "LIPTI",
  liveoak: "LIVTP",
  llano: "PTCLC",
  loving: "LOVTP",
  lubbock: "LUBTP",
  lynn: "LYNTP",
  madison: "MADTP",
  marion: "PJATP",
  martin: "MARTP",
  mason: "SSEMC",
  matagorda: "MAGTP",
  maverick: "MAVTP",
  mcculloch: "MULPR",
  mclennan: "MLNMP",
  mcmullen: "MCMTP",
  medina: "MEDTP",
  menard: "MENTP",
  midland: "MIDTP",
  milam: "ATTPR",
  mitchell: "MTCTP",
  montague: "MTGTP",
  montgomery: "MONTP",
  morris: "MRSTP",
  nacogdoches: "NACTP",
  navarro: "NAVTP",
  newton: "GSANC",
  nolan: "HOMNC",
  nueces: "NUETP",
  ochiltree: "OCHTP",
  oldham: "OLDTP",
  orange: "SECTP",
  palopinto: "PPCTP",
  panola: "PANPR",
  parker: "PKRTP",
  pecos: "PECTP",
  polk: "PCTPL",
  potter: "POTTP",
  presidio: "PRETP",
  rains: "RAITP",
  randall: "RDLMP",
  reagan: "REATP",
  reeves: "REETP",
  refugio: "REFTP",
  roberts: "ROBTP",
  robertson: "GTCPR",
  rockwall: "RKWMP",
  runnels: "BALPR",
  rusk: "RCAPR",
  sabine: "RGNPF",
  sanaugustine: "SATPR",
  sanjacinto: "SJCTP",
  sanpatricio: "SPCTP",
  sansaba: "SABTP",
  schleicher: "SCHTP",
  scurry: "SCRTP",
  shackelford: "SHATP",
  shelby: "JKMTP",
  smith: "SMCTP",
  somervell: "SOMTP",
  starr: "STRTP",
  stephens: "STETP",
  sterling: "STLTP",
  stonewall: "STNTP",
  sutton: "SUTTP",
  tarrant: "TARTP",
  taylor: "TAYTP",
  terrell: "TRLTP",
  terry: "TERTP",
  throckmorton: "TCAPR",
  titus: "TITTP",
  tomgreen: "ANGPR",
  travis: "TRVMP",
  trinity: "TRNTC",
  tyler: "TYLTP",
  upshur: "UCAPR",
  upton: "UPTTP",
  valverde: "VVLTP",
  vanzandt: "VZTTP",
  victoria: "VICTP",
  walker: "WLKTP",
  waller: "WALTP",
  ward: "WARTP",
  washington: "WASTP",
  webb: "WEBTP",
  wharton: "WCRLR",
  wheeler: "WHETP",
  wichita: "WICTP",
  wilbarger: "WLBTP",
  willacy: "WCYTP",
  williamson: "WMSMP",
  wilson: "WILTP",
  winkler: "WINTP",
  wise: "WISTP",
  wood: "WOOTP",
  yoakum: "YOATP",
  young: "YCTPR",
  zapata: "ZPTTP",
  zavala: "ZAVTP",
};

export interface CountyRecordsRecordInput {
  county_slug: string;
  number?: string | null;
  book?: string | null;
  volume?: string | null;
  page?: string | null;
  filed_date?: string | null;
  grantors?: readonly string[];
  grantees?: readonly string[];
}

export function normalizeCountyKey(countySlug: string): string {
  return countySlug
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/county$/, "");
}

export function getCountyRecordsDatabase(countySlug: string): string | null {
  const key = normalizeCountyKey(countySlug);
  return COUNTYRECORDS_DB_BY_COUNTY[key] ?? null;
}

function formatMdy(isoDate?: string | null): string {
  if (!isoDate) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return "";
  return `${match[2]}/${match[3]}/${match[1]}`;
}

export function buildCountyRecordsDatabaseUrl(countySlug: string): string | null {
  const database = getCountyRecordsDatabase(countySlug);
  if (!database) return null;
  return `${COUNTYRECORDS_LANDING}?Database=${encodeURIComponent(database)}`;
}

export function buildCountyRecordsRecordUrl(record: CountyRecordsRecordInput): string | null {
  // Safe GET fallback URL (selects the county database without triggering "No Database Selected").
  // Left-clicks use openCountyRecordsRecord() to resolve the direct hfpage.aspx document URL.
  return buildCountyRecordsDatabaseUrl(record.county_slug);
}

export function buildCountyRecordsPartyUrl(
  countySlug: string,
  partyName: string
): string | null {
  if (!partyName.trim()) return null;
  return buildCountyRecordsDatabaseUrl(countySlug);
}

export function copyPartyNameToClipboard(partyName: string): void {
  const cleaned = partyName.trim();
  if (!cleaned || typeof navigator === "undefined" || !navigator.clipboard) return;
  void navigator.clipboard.writeText(cleaned).catch(() => undefined);
}

function renderPopupLoading(popup: Window, database: string, hint: string | null): void {
  try {
    popup.document.title = "Opening CountyRecords.com…";
    popup.document.body.style.cssText =
      "margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;" +
      "background:#f7f4ee;color:#1d1b18;font-family:system-ui,-apple-system,sans-serif;";
    const box = popup.document.createElement("div");
    box.style.cssText =
      "padding:24px 28px;border:1px solid #d7d0c3;background:#fbf9f4;max-width:420px;text-align:center;";
    const heading = popup.document.createElement("p");
    heading.textContent = "Opening CountyRecords.com…";
    heading.style.cssText = "margin:0 0 8px;font-weight:600;font-size:15px;";
    const sub = popup.document.createElement("p");
    sub.textContent = hint ? `Resolving ${hint}` : `Selecting database ${database}`;
    sub.style.cssText = "margin:0;color:#665f55;font-size:12px;font-family:monospace;";
    box.append(heading, sub);
    popup.document.body.replaceChildren(box);
  } catch {
    // Ignore cross-origin or popup document access errors.
  }
}

function renderPopupFallback(
  popup: Window,
  targetUrl: string,
  message: string,
  copiedLabel: string | null
): void {
  try {
    popup.document.title = "CountyRecords.com — Opening County Search";
    popup.document.body.style.cssText =
      "margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;" +
      "background:#f7f4ee;color:#1d1b18;font-family:system-ui,-apple-system,sans-serif;";
    const box = popup.document.createElement("div");
    box.style.cssText =
      "padding:24px 28px;border:1px solid #d7d0c3;background:#fbf9f4;max-width:480px;text-align:center;";
    const heading = popup.document.createElement("p");
    heading.textContent = "Opening CountyRecords.com Search…";
    heading.style.cssText = "margin:0 0 10px;font-weight:600;font-size:15px;";
    const msg = popup.document.createElement("p");
    msg.textContent = message;
    msg.style.cssText = "margin:0 0 10px;color:#4e483f;font-size:13px;line-height:1.45;";
    box.append(heading, msg);
    if (copiedLabel) {
      const copied = popup.document.createElement("p");
      copied.textContent = `Copied ${copiedLabel} to clipboard for quick search.`;
      copied.style.cssText =
        "margin:0 0 14px;color:#665f55;font-size:12px;font-family:monospace;";
      box.append(copied);
    }
    const link = popup.document.createElement("a");
    link.href = targetUrl;
    link.textContent = "Continue to CountyRecords.com →";
    link.style.cssText =
      "display:inline-block;padding:8px 14px;background:#8d1f35;color:#fff;" +
      "text-decoration:none;font-size:12px;font-weight:600;";
    box.append(link);
    popup.document.body.replaceChildren(box);
  } catch {
    // Ignore popup DOM errors.
  }
}

export async function openCountyRecordsRecord(
  record: CountyRecordsRecordInput,
  apiKey?: string
): Promise<void> {
  const database = getCountyRecordsDatabase(record.county_slug);
  if (!database) return;

  const fallbackUrl = `${COUNTYRECORDS_LANDING}?Database=${encodeURIComponent(database)}`;
  const hint = getCountyRecordsRecordHint(record);

  // Open tab synchronously in the click gesture so popup blockers allow it.
  const popup = window.open("", "_blank");
  if (popup) {
    renderPopupLoading(popup, database, hint);
  }

  let targetUrl = fallbackUrl;
  let matchType: "document" | "database" = "database";
  let fallbackMessage: string | null = null;
  try {
    const resolved = await resolveCountyRecordsUrl(
      {
        database,
        number: record.number ?? null,
        book: record.book ?? null,
        volume: record.volume ?? null,
        page: record.page ?? null,
        filed_date: record.filed_date ?? null,
        grantors: record.grantors ? [...record.grantors] : [],
        grantees: record.grantees ? [...record.grantees] : [],
      },
      apiKey
    );
    if (resolved.url) {
      targetUrl = resolved.url;
    }
    matchType = resolved.match_type;
    fallbackMessage = resolved.message ?? null;
  } catch {
    fallbackMessage = "Could not resolve direct document link; opened county search.";
  }

  if (matchType === "database") {
    const copyValue = (record.number ?? "").trim() || (record.volume || record.book || "").trim();
    const copiedLabel = (record.number ?? "").trim()
      ? `#${(record.number ?? "").trim()}`
      : copyValue
        ? `Vol ${copyValue}`
        : null;
    if (copyValue) {
      copyPartyNameToClipboard(copyValue);
    }
    if (popup && !popup.closed && fallbackMessage) {
      renderPopupFallback(popup, targetUrl, fallbackMessage, copiedLabel);
      window.setTimeout(() => {
        if (!popup.closed) {
          popup.location.replace(targetUrl);
        }
      }, 2200);
      return;
    }
  }

  if (popup && !popup.closed) {
    popup.location.replace(targetUrl);
  } else {
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }
}

export function getCountyRecordsRecordHint(record: CountyRecordsRecordInput): string | null {
  const database = getCountyRecordsDatabase(record.county_slug);
  if (!database) return null;
  const num = (record.number ?? "").trim();
  if (num) return `${database} · #${num}`;
  const volume = (record.volume || record.book || "").trim();
  const page = (record.page || "").trim();
  if (volume || page) return `${database} · Vol ${volume || "—"} / Pg ${page || "—"}`;
  const mdy = formatMdy(record.filed_date);
  if (mdy) return `${database} · ${mdy}`;
  return database;
}
