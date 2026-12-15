// Texas county -> CountyRecords.com halFILE database code.
// Derived from indio-scrapers/utils/scraper/scraper/data/county_sources.json.
const COUNTYRECORDS_BASE = "https://www.countyrecords.com/scripts/hflook.aspx";

const SEARCH_FIELDS: readonly string[] = [
  "PRSERV",
  "PRSERVB",
  "PRRMNAME",
  "PRFOLDER",
  "PRQUEUE",
  "TrackingNumber",
  "FIELD7",
  "BookType",
  "Volume",
  "SEARCHTYPEPAGE",
  "Page",
  "SEARCHTYPE11",
  "FIELD11",
  "FIELD12",
  "FIELD12B",
  "FIELD13",
  "FIELD13B",
  "CROSSNAMETYPE",
  "CROSSNAMEFIELD",
  "FIELD14",
  "FIELD15",
  "Sub_Block_Lot",
  "Sub_Block_LotB",
  "Sub_Block_LotC",
  "SEARCHTYPEABSTRACT",
  "Abstract",
  "SEARCHTYPEACRES",
  "Acres",
  "AcresB",
  "FIELD19",
  "Consideration",
  "Parcel_ID",
  "FIELD20",
  "Remarks",
  "Sec_Twn_Rnge",
  "Sec_Twn_RngeB",
  "Sec_Twn_RngeC",
  "Sec_Twn_RngeD",
  "Sec_Twn_RngeE",
  "Sec_Twn_RngeF",
  "ORDERBY",
];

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

function wrapWildcard(value: string): string {
  const stripped = value.trim().replace(/^%+|%+$/g, "");
  return stripped ? `%${stripped}%` : "";
}

function buildUrl(
  database: string,
  overrides: Partial<Record<string, string>>
): string {
  const params = new URLSearchParams();
  params.set("database", database);

  const values: Record<string, string> = {};
  for (const field of SEARCH_FIELDS) {
    values[field] = "";
  }
  Object.assign(values, {
    BookType: "halCode",
    SEARCHTYPEPAGE: "begin",
    SEARCHTYPE11: "EXACT",
    FIELD11: " ",
    CROSSNAMETYPE: "begin",
    Sub_Block_Lot: "halCode",
    SEARCHTYPEABSTRACT: "EXACT",
    Abstract: "halCode",
    SEARCHTYPEACRES: "RANGE",
    Sec_Twn_Rnge: "halCode",
    ORDERBY: "primetable.Date_Filed, primetable.Instrument_No, primetable.PRSERV",
  });
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      values[key] = value;
    }
  }

  for (const field of SEARCH_FIELDS) {
    params.set(field, values[field] ?? "");
  }
  params.set("detailsearch", "true");
  return `${COUNTYRECORDS_BASE}?${params.toString()}`;
}

export function buildCountyRecordsRecordUrl(record: CountyRecordsRecordInput): string | null {
  const database = getCountyRecordsDatabase(record.county_slug);
  if (!database) return null;

  const numberPattern = wrapWildcard(record.number ?? "");
  if (numberPattern) {
    return buildUrl(database, { FIELD7: numberPattern });
  }

  const volume = (record.volume || record.book || "").trim();
  const page = (record.page || "").trim();
  if (volume || page) {
    return buildUrl(database, { Volume: volume, Page: page });
  }

  const mdy = formatMdy(record.filed_date);
  const firstParty = (record.grantors?.[0] || record.grantees?.[0] || "").trim();
  if (mdy || firstParty) {
    return buildUrl(database, {
      FIELD12: mdy,
      FIELD12B: mdy,
      CROSSNAMEFIELD: firstParty,
    });
  }

  return `https://www.countyrecords.com/scripts/hfweb.aspx?Database=${encodeURIComponent(database)}`;
}

export function buildCountyRecordsPartyUrl(
  countySlug: string,
  partyName: string
): string | null {
  const database = getCountyRecordsDatabase(countySlug);
  const cleaned = partyName.trim();
  if (!database || !cleaned) return null;
  return buildUrl(database, {
    CROSSNAMEFIELD: cleaned,
    CROSSNAMETYPE: "begin",
  });
}

export function getCountyRecordsRecordHint(record: CountyRecordsRecordInput): string | null {
  const database = getCountyRecordsDatabase(record.county_slug);
  if (!database) return null;
  const numberPattern = wrapWildcard(record.number ?? "");
  if (numberPattern) return `${database} · ${numberPattern}`;
  const volume = (record.volume || record.book || "").trim();
  const page = (record.page || "").trim();
  if (volume || page) return `${database} · Vol ${volume || "—"} / Pg ${page || "—"}`;
  const mdy = formatMdy(record.filed_date);
  if (mdy) return `${database} · ${mdy}`;
  return database;
}
