"use strict";
/* קריאה יומית לקבוצה — PWA
   מצב משותף ב-Firestore (או localStorage במצב דמו כשאין config).
   טקסטי קריאה נטענים מ-Sefaria בזמן ריצה ונטמנים במטמון. */

const $ = (sel) => document.querySelector(sel);
const TZ = "Asia/Jerusalem";

/* ---------- לוח קריאה שבועי ----------
   weekday: 0=ראשון ... 6=שבת
   refs: הפניות Sefaria לטקסט החלק (לטעינה במסך הקריאה) */

/* ---------- טקסטים מקומיים מהמקורות שנתנאל שלח ----------
   טקסטים עתיקים/מסורתיים; העיצוב והפירושים המודרניים של האתרים לא הועתקו. */
const SRC_TIKUN = "https://hm-news.co.il/wp-content/uploads/2020/09/%D7%AA%D7%99%D7%A7%D7%95%D7%9F-%D7%94%D7%A0%D7%A4%D7%A9-%D7%95%D7%AA%D7%A4%D7%99%D7%9C%D7%AA-%D7%94%D7%A4%D7%A8%D7%A0%D7%A1%D7%94.pdf";
const SRC_SHIRA = "https://nerlazadik.co.il/%D7%A4%D7%A8%D7%A7-%D7%A9%D7%99%D7%A8%D7%94-%D7%A9%D7%99%D7%A8%D7%AA-%D7%94%D7%91%D7%A8%D7%99%D7%90%D7%94-%D7%A9%D7%9C%D7%9D/";

const SHIRA_INTRO = [
  "אמר רבי, כל העוסק בפרק שירה בעולם הזה, זוכה ללמוד וללמד, לשמור ולעשות ולקיים, ותלמודו מתקיים בידו, וניצול מיצר הרע, ומפגע רע, ומחיבוט הקבר, ומדינה של גיהנם, ומחבלו של משיח, ומאריך ימים, וזוכה לימות המשיח, ולחיי העולם הבא.",
  "תניא אמר רבי אליעזר, כל האומר שירה זו בעולם הזה, זוכה ואומרו לעולם הבא, שנאמר אז ישיר משה — שר לא נאמר אלא ישיר, אותו לעתיד לבוא.",
  "תניא רבי אליעזר הגדול אומר, כל העוסק בפרק שירה זה בכל יום, מעיד אני עליו שהוא בן העולם הבא, וניצול מפגע רע, ומיצר הרע, ומדין קשה, ומשטן, ומכל מיני משחית ומזיקין. גמור בכל לבבך ובכל נפשך לדעת דרכי ולשמור מצוותי וחוקי. נצור תורתי בלבבך ונגד עיניך תהיה יראתי. שמור פיך ולשונך מכל חטא ואשמה, ואני אהיה עמך בכל מקום שתלך, ואלמדך שכל ובינה מכל דבר. והוי יודע שכל מה שברא הקדוש ברוך הוא לא בראו כי אם לכבודו, שנאמר: כל הנקרא בשמי ולכבודי בראתיו יצרתיו אף עשיתיו (ישעיה מג, ז).",
  "אמרו חז״ל על דוד מלך ישראל, בשעה שסיים ספר תהילים זחה דעתו עליו ואמר לפני הקדוש ברוך הוא: יש בריה בעולמך שאומרת שירות ותשבחות יותר ממני? באותה שעה נזדמנה לו צפרדע אחת, ואמרה לו: דוד אל תזוח דעתך עליך, שאני אומרת שירות ותשבחות יותר ממך. ולא עוד אלא כל שירה שאני אומרת ממשלת עליה שלושת אלפים משלים, שנאמר: וידבר שלושת אלפים משל ויהי שירו חמשה ואלף (מלכים א ה, יב). ולא עוד אלא שאני עוסקת במצוה גדולה, וזו היא המצוה שאני עוסקת בה: יש בשפת הים מין אחד שאין פרנסתו כי אם מן המים, ובשעה שהוא רעב נוטלני ואוכלני. זו היא המצוה, לקיים מה שנאמר: אם רעב שנאך האכילהו לחם, ואם צמא השקהו מים, כי גחלים אתה חותה על ראשו, וה׳ ישלם לך (משלי כה, כא–כב) — אל תקרי ישלם לך אלא ישלימנו לך.",
];

const NEFESH_INTRO = [
  "שש מצוות חיובן תמידי — לא יפסקו מהאדם אפילו רגע אחד כל ימיו, וכל זמן וכל רגע שיחשוב בהן קיים מצות עשה:",
  "א. להאמין בה׳ — אנכי ה׳ אלהיך אשר הוצאתיך מארץ מצרים מבית עבדים (שמות כ, ב).",
  "ב. שלא להאמין זולתו — לא יהיה לך אלהים אחרים על פני (שמות כ, ג).",
  "ג. יחוד ה׳ — שמע ישראל ה׳ אלהינו ה׳ אחד (דברים ו, ד).",
  "ד. אהבת ה׳ — ואהבת את ה׳ אלהיך בכל לבבך ובכל נפשך ובכל מאדך (דברים ו, ה).",
  "ה. יראת ה׳ — את ה׳ אלהיך תירא (דברים ו, יג).",
  "ו. שלא לתור אחר מחשבת הלב וראיית העיניים — ולא תתורו אחרי לבבכם ואחרי עיניכם אשר אתם זנים אחריהם (במדבר טו, לט).",
  "לכו נרננה לה׳, נריעה לצור ישענו (תהילים צה, א).",
];

const NEFESH_CLOSING = [
  "גל עיני ואביטה נפלאות מתורתך (תהילים קיט, יח).",
  "השיבה לי ששון ישעך, ורוח נדיבה תסמכני (תהילים נא, יד).",
  "אור זרע לצדיק, ולישרי לב שמחה (תהילים צז, יא).",
  "עשה עמי אות לטובה, ויראו שנאי ויבשו, כי אתה ה׳ עזרתני ונחמתני (תהילים פו, יז).",
  "לישועתך קויתי ה׳ (בראשית מט, יח).",
  "המלאך הגאל אתי מכל רע יברך את הנערים, ויקרא בהם שמי ושם אבתי אברהם ויצחק, וידגו לרב בקרב הארץ (בראשית מח, טז).",
  "אנא ה׳ הושיעה נא, אנא ה׳ הצליחה נא (תהילים קיח, כה).",
  "נר לרגלי דברך, ואור לנתיבתי (תהילים קיט, קה).",
  "ואת האנשים אשר פתח הבית הכו בסנורים מקטן ועד גדול, וילאו למצא הפתח (בראשית יט, יא).",
  "בשם ה׳ אלהי ישראל: מימיני מיכאל, ומשמאלי גבריאל, ומלפני אוריאל, ומאחורי רפאל, ועל ראשי שכינת אל.",
  "ויאמר שבע פעמים בנשימה אחת: אוריא״ל.",
  "עד כאן תיקון הנפש. והאומרו בכל יום תמיד — ינצל מכל רע.",
];

const PARNASA_PRAYER = [
  "יהא רעוא מן קדם עתיקא קדישא, אתה הוא ה׳ האלהים, הזן ומפרנס ומכלכל ברחמיך הרבים לכל הברואים, מקרני ראמים ועד ביצי כנים, ככתוב: טרף נתן ליראיו, יזכור לעולם בריתו (תהילים קיא, ה). פותח את ידך ומשביע לכל חי רצון (תהילים קמה, טז) — ויכוון בראשי תיבות וסופי תיבות פא״י חת״ך.",
  "יהי רצון מלפניך ה׳ אלהינו ואלהי אבותינו, מלך היה הוה ויהיה, עשה למען רחמיך הרבים והגדולים, ולמען תורתך הקדושה והטהורה, ולמען אבותינו הקדושים אברהם יצחק וישראל, ולמען משה ואהרן, דוד ושלמה, ופנחס ושבעים זקנים, ושמואל הרמתי ובניהו בן יהוידע, ורב המנונא סבא ורבי פנחס בן יאיר, והרשב״י וחבריו, ורבי חנינא ורב גליאל נער ועשרה הרוגי מלכות, וכל התנאים והאמוראים והסבוראים והגאונים, והאר״י ז״ל וחבריו, וכל הצדיקים והחסידים והתמימים והישרים בלבותם שהיו מיום שנברא העולם.",
  "ולמען שמך הגדול הגבור והנורא, בזכות שם הוי״ה ברוך הוא יתברך שנקודו אחד מן הנקודים שכוונו בהם במזמור שקראנו לפניך, עתה הממונה על הפרנסה שהוא (דיקרנוסא) היוצא מפסוק: והריקותי לכם ברכה עד בלי די (מלאכי ג, י), ומפסוק: נסה עלינו אור פניך ה׳ (תהילים ד, ז) — והשם הנזכר גימטריה חת״ך — המצפים תמיד לישועתך ומיחלים לחסדך.",
  "כעיני עבדים אל יד אדוניהם, כעיני שפחה אל יד גבירתה — שנהיה אנו עבדיך בני אהוביך ובני ביתנו וכל עמך בית ישראל בכלל הרחמים והחן והחסד, שתתן ותזמין ותמציא לנו ולסומכים על שולחננו ולכל הנלוים אלינו ולכל ישראל פרנסתנו וכסותנו, פרנסה טובה וכלכלה טובה, לחם לאכול ובגד ללבוש ועושר וכבוד, בשנה זו הבאה עלינו לשלום ובכל שנה ושנה ובכל יום ויום ובכל שעה ושעה ובכל רגע ורגע, די מחסורינו וספוקינו וצרכינו, ספוק הראוי לבני אדם החשובים כל ימי חיינו על הארץ, ותזמין לנו כל צרכנו קודם שנצטרך להם, ותמלא ידינו מברכותיך במלוי ריחי, ותשבענו מטובך במזוני רויחי ושבע גדול, ולא בצמצום, בהתר ולא באסור, בכבוד ולא בבזוי, בנחת ולא בצער כלל, לחיים ולשלום לשבע ולברכה, משפע ברכה העליונה בלי טרח כלל, כדי שנוכל לעשות רצונך ולעסוק בתורתך ולקים מצותיך, שאם אתה לא תרחמנו מי ירחמנו, עליך השלכנו יהבנו, מרחם אמנו, אלהינו אתה, יאמן נא דבריך אשר דברת: השלך על ה׳ יהבך והוא יכלכלך (תהילים נה, כג).",
  "אנא ה׳ אלהינו ואלהי אבותינו, עשה עמנו חסד חנם, חסד ואמת, ותכנס לנו לפנים משורת הדין. ואם המזל הורה עלינו העניות, שדד המזל והמערכה למען שמך שם שד״י. ואם נגזר עלינו הרע מה״א עילאה, יתבטל על ידי אות יו״ד שהוא אבא. ואם נגזר עלינו הרע מה״א תתאה, יתבטל על ידי אות וי״ו שהוא זעיר אנפין, ואשה יפרנו.",
  "יהי רצון מלפניך ה׳ אלהינו ואלהי אבותינו, עשה למען שמותיך ורחמיך וחסדיך הקדושים, שיהיו מזונותינו ופרנסתנו וכסותנו וכסות עמך בית ישראל בידך המלאה והרחבה הקדושה והטהורה, ואל תצריכנו לידי מתנות בשר ודם, אלא בשמך הגדול הגבור והנורא חננו, אבינו פרנסנו, אבינו כלכלנו, אבינו ומאוצר מתנת חנם תכלכלנו ותפרנסנו ותשפיע עלינו שפע רצון מלא ברכת ה׳. יהיו לרצון אמרי פי והגיון לבי לפניך ה׳ צורי וגאלי (תהילים יט, טו). פותח את ידך ומשביע לכל חי רצון (תהילים קמה, טז). יפתח ה׳ לך את אוצרו הטוב את השמים לתת מטר ארצך בעתו ולברך את כל מעשה ידיך, והלוית גוים רבים ואתה לא תלוה (דברים כח, יב). בין הערבים תאכלו בשר ובבקר תשבעו לחם (שמות טז, יב).",
];

const PARNASA_END = [
  "ואומרים מזמור לדוד (תהילים כג) — למעלה.",
  "להגיד 7 פעמים ישר והפוך: ויהי ה׳ את יוסף ויהי איש מצליח ויהי בבית אדניו המצרי (בראשית לט, ב); והפוך: המצרי אדניו בבית ויהי מצליח איש ויהי יוסף את ה׳ ויהי.",
];


function hebrewNumeral(n) {
  const ones = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
  const tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
  const hundreds = ["", "ק", "ר", "ש", "ת"];
  let s = "";
  while (n >= 400) { s += "ת"; n -= 400; }
  s += hundreds[Math.floor(n / 100)]; n %= 100;
  if (n === 15) return s + "טו";
  if (n === 16) return s + "טז";
  s += tens[Math.floor(n / 10)] + ones[n % 10];
  return s;
}

const SCHEDULE = {
  0: [{ id: "shirat", title: "שירת הבריאה",
        source: { label: "פרק שירה – שירת הבריאה השלם, נר להצדיק", url: SRC_SHIRA },
        intro: { label: "הקדמה לפרק שירה", blocks: [{ paragraphs: SHIRA_INTRO }] },
        outro: { label: "בקשה לאחר אמירת פרק שירה",
                 blocks: [{ refs: ["Perek_Shirah, Concluding Prayer"] }] },
        portions: ["א", "ב", "ג", "ד", "ה", "ו"].map((label, i) => ({
          label, refs: [`Perek_Shirah.${i + 1}`], refLabel: `פרק שירה, פרק ${label}` })) }],
  1: [{ id: "ramban", title: "איגרת הרמב״ן", portions: [],
        wholeRefs: ["Iggeret_HaRamban"], wholeLabel: "איגרת הרמב״ן — הטקסט המלא",
        statusLabels: { received: "קיבלתי", read: "קראתי ✅" } }],
  2: [{ id: "balak", title: "פרשת בלק", portions: [],
        wholeRefs: ["Numbers.22.2-25.9"], wholeLabel: "פרשת בלק — הטקסט המלא (במדבר כ״ב:ב–כ״ה:ט)",
        statusLabels: { received: "קיבלתי", read: "קראתי ✅" } }],
  3: [{ id: "nefesh", title: "תיקון הנפש",
        note: "תיקון הנפש ותפילת הפרנסה, כפי שיסדו רבינו יאשיהו פינטו: שש מצוות תמידיות, פרקי תהילים בחלוקה לחלקים, סיום, ותיקון מיוחד לפרנסה.",
        source: { label: "תיקון הנפש ותפילת הפרנסה (PDF)", url: SRC_TIKUN },
        intro: { label: "שש מצוות תמידיות", blocks: [{ paragraphs: NEFESH_INTRO }] },
        outro: { label: "סיום + תיקון מיוחד לפרנסה", blocks: [
          { heading: "סיום תיקון הנפש", paragraphs: NEFESH_CLOSING },
          { heading: "תיקון מיוחד לפרנסה — מזמור כ״ד", refs: ["Psalms.24"] },
          { paragraphs: PARNASA_PRAYER },
          { heading: "מזמור לדוד (תהילים כ״ג)", refs: ["Psalms.23"] },
          { paragraphs: PARNASA_END },
        ] },
        portions: [[1, 6, "א+ו"], [20, 24, "כ+כד"], [67, 91, "סז+צא"],
                   [100, 111, "ק+קיא"], [121, 144, "קכא+קמד"], [145, 150, "קמה+קנ"]]
          .map(([a, b, label]) => ({
            label,
            refs: b ? [`Psalms.${a}`, `Psalms.${b}`] : [`Psalms.${a}`],
            refLabel: `תהילים ${label}`,
          })) }],
  4: [{ id: "klali", title: "תיקון הכללי",
        portions: [[16, 32, "טז+לב"], [41, 42, "מא+מב"], [59, 77, "נט+עז"],
                   [90, 105, "צ+קה"], [137, 150, "קלז+קנ"]]
          .map(([a, b, label]) => ({ label, refs: [`Psalms.${a}`, `Psalms.${b}`],
                                     refLabel: `תהילים ${label}` })) }],
  5: [
    { id: "shir", title: "שיר השירים",
      portions: ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח"].map((label, i) => ({
        label, refs: [`Song_of_Songs.${i + 1}`], refLabel: `שיר השירים, פרק ${label}` })) },
    { id: "devarim", title: "ספר דברים",
      note: "הרשימה כמו שהקבוצה קוראת.",
      portions: [
        { label: "דברים - אורלי", refs: ["Deuteronomy.1.1-3.22"], refLabel: "פרשת דברים (א:א–ג:כב)" },
        { label: "ואתחנן", refs: ["Deuteronomy.3.23-7.11"], refLabel: "פרשת ואתחנן (ג:כג–ז:יא)" },
        { label: "עקב", refs: ["Deuteronomy.7.12-11.25"], refLabel: "פרשת עקב (ז:יב–יא:כה)" },
        { label: "ראה", refs: ["Deuteronomy.11.26-16.17"], refLabel: "פרשת ראה (יא:כו–טז:יז)" },
        { label: "כי תצא", refs: ["Deuteronomy.21.10-25.19"], refLabel: "פרשת כי תצא (כא:י–כה:יט)" },
        { label: "כי תבוא", refs: ["Deuteronomy.26.1-29.8"], refLabel: "פרשת כי תבוא (כו:א–כט:ח)" },
        { label: "ניצבים", refs: ["Deuteronomy.29.9-30.20"], refLabel: "פרשת ניצבים (כט:ט–ל:כ)" },
        { label: "וילך", refs: ["Deuteronomy.31"], refLabel: "פרשת וילך (לא)" },
        { label: "האזינו", refs: ["Deuteronomy.32"], refLabel: "פרשת האזינו (לב)" },
        { label: "וזאת הברכה", refs: ["Deuteronomy.33.1-34.12"], refLabel: "פרשת וזאת הברכה (לג:א–לד:יב)" },
      ] },
  ],
  6: [],
};
const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

/* ---------- תאריכים בשעון ישראל ---------- */
function israelNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23", weekday: "short",
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get("weekday")];
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: +get("hour"), weekday: wd };
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function weekdayOf(dateStr) { return new Date(dateStr + "T12:00:00Z").getUTCDay(); }
function prettyDate(dateStr) {
  return new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(dateStr + "T12:00:00Z"));
}

/* ---------- מצב / Firebase ---------- */
const cfg = (globalThis.APP_CONFIG || {});
const hasFirebaseConfig = !!(cfg.firebase && cfg.firebase.apiKey &&
  !String(cfg.firebase.apiKey).startsWith("PASTE_"));
const firebaseReady = !!(hasFirebaseConfig && globalThis.firebase);
let db = null;
if (firebaseReady) {
  try {
    firebase.initializeApp(cfg.firebase);
    db = firebase.firestore();
    db.enablePersistence({ synchronizeTabs: true }).catch(console.warn);
  } catch (e) { console.error("Firebase init failed", e); }
}
const demoMode = !db && !hasFirebaseConfig;
const offlineMode = !db && hasFirebaseConfig;

function demoLoad(date) {
  try { return JSON.parse(localStorage.getItem("demo-day-" + date)) || { claims: {}, statuses: {} }; }
  catch { return { claims: {}, statuses: {} }; }
}
function demoSave(date, data) { localStorage.setItem("demo-day-" + date, JSON.stringify(data)); }

/* ---------- שם משתמש ---------- */
let myName = localStorage.getItem("reader-name") || "";
const nameInput = $("#name-input");
nameInput.value = myName;
function requireName() {
  if (myName) return true;
  toast("קודם כתוב את השם שלך למעלה ושמור 🙂");
  nameInput.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
  return false;
}
$("#name-save").addEventListener("click", () => {
  const v = nameInput.value.trim();
  if (!v) { toast("כתוב שם קודם"); return; }
  myName = v;
  localStorage.setItem("reader-name", v);
  $("#name-hint").textContent = `שלום ${v}! השם נשמר במכשיר הזה.`;
  toast("השם נשמר ✅");
  syncToken().catch(console.warn);
  renderCurrent();
});
nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#name-save").click(); });
if (!myName) document.getElementById("settings").open = true;
if (myName) $("#name-hint").textContent = `שלום ${myName}! אפשר לשנות שם ולשמור שוב.`;

/* ---------- עזרים ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function statusKey(sectionId, name) {
  return sectionId + "__" + encodeURIComponent(name).replace(/%/g, "_");
}

/* ---------- פעולות על המצב המשותף ---------- */
// בחירה מרובה: כמה אנשים יכולים לקחת את אותו חלק. claims[key] הוא מערך.
// תאימות לאחור: ערך ישן כאובייקט יחיד מנורמל למערך.
function claimList(v) {
  return (!v ? [] : (Array.isArray(v) ? v : [v]))
    .filter((c) => c && typeof c === "object" && typeof c.name === "string");
}
function sanitizeDayData(data) {
  const d = (data && typeof data === "object") ? data : {};
  d.claims = (d.claims && typeof d.claims === "object" && !Array.isArray(d.claims)) ? d.claims : {};
  d.statuses = (d.statuses && typeof d.statuses === "object" && !Array.isArray(d.statuses)) ? d.statuses : {};
  for (const k of Object.keys(d.statuses)) {
    const s = d.statuses[k];
    if (!s || typeof s !== "object" || Array.isArray(s) || typeof s.name !== "string") delete d.statuses[k];
  }
  return d;
}

async function claimPortion(date, key) {
  if (!requireName()) return;
  if (offlineMode) { toast("אין חיבור, נסה שוב"); return; }
  if (demoMode) {
    const d = demoLoad(date);
    const list = claimList(d.claims[key]);
    if (list.some((c) => c.name === myName)) { toast("כבר לקחת את החלק הזה"); return; }
    d.claims[key] = [...list, { name: myName, at: Date.now() }];
    demoSave(date, d); renderCurrent(); return;
  }
  const ref = db.collection("days").doc(date);
  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() : { claims: {}, statuses: {} };
      data.claims = data.claims || {};
      const list = claimList(data.claims[key]);
      if (list.some((c) => c.name === myName)) throw new Error("mine");
      data.claims[key] = [...list, { name: myName, at: Date.now() }];
      data.updatedAt = Date.now();
      tx.set(ref, data);
    });
    toast("החלק שלך ✅");
  } catch (e) {
    toast(e.message === "mine" ? "כבר לקחת את החלק הזה" : "אין חיבור, נסה שוב");
  }
}
async function unclaimPortion(date, key) {
  if (offlineMode) { toast("אין חיבור, נסה שוב"); return; }
  if (demoMode) {
    const d = demoLoad(date);
    const rest = claimList(d.claims[key]).filter((c) => c.name !== myName);
    if (rest.length) d.claims[key] = rest; else delete d.claims[key];
    demoSave(date, d); renderCurrent(); return;
  }
  const ref = db.collection("days").doc(date);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const data = snap.data();
    if (data.claims && data.claims[key]) {
      const rest = claimList(data.claims[key]).filter((c) => c.name !== myName);
      if (rest.length) data.claims[key] = rest; else delete data.claims[key];
      data.updatedAt = Date.now();
      tx.set(ref, data);
    }
  }).catch(() => toast("אין חיבור, נסה שוב"));
}
async function setStatus(date, sectionId, field, value) {
  if (!requireName()) return false;
  const key = statusKey(sectionId, myName);
  if (offlineMode) { toast("אין חיבור, נסה שוב"); return false; }
  if (demoMode) {
    const d = demoLoad(date);
    d.statuses[key] = { ...(d.statuses[key] || {}), name: myName, [field]: value };
    demoSave(date, d); renderCurrent(); return true;
  }
  const ref = db.collection("days").doc(date);
  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() : { claims: {}, statuses: {} };
      data.statuses = data.statuses || {};
      data.statuses[key] = { ...(data.statuses[key] || {}), name: myName, [field]: value };
      data.updatedAt = Date.now();
      tx.set(ref, data);
    });
    return true;
  } catch { toast("אין חיבור, נסה שוב"); return false; }
}

/* ---------- תצוגת יום ---------- */
let currentTab = israelNow().hour >= 19 ? "tomorrow" : "today";
let unsubscribe = null;
let currentData = { claims: {}, statuses: {} };
let currentDate = null;
let pickedDate = null;
function openDay(date) {
  pickedDate = date;
  currentTab = "day";
  currentDate = null;
  $("#history-view").hidden = true;
  $("#day-view").hidden = false;
  renderCurrent();
}

function dateForTab(tab) {
  if (tab === "day") return pickedDate;
  const today = israelNow().date;
  return tab === "tomorrow" ? addDays(today, 1) : today;
}

function renderDay(date, data) {
  const wd = weekdayOf(date);
  const sections = SCHEDULE[wd] || [];
  const view = $("#day-view");
  let html = `<div class="card">
    <h2 class="day-title">יום ${DAY_NAMES[wd]}</h2>
    <p class="day-date">${prettyDate(date)}</p>`;
  const friday = addDays(israelNow().date, -1);
  if (israelNow().weekday === 6 && date !== friday) {
    html += `<div class="row"><button class="btn btn-primary" data-open-friday type="button">סימון קריאה ליום שישי</button></div>`;
  }
  if (!sections.length) {
    html += `<p class="empty-note">שבת — אין קריאה 🌙<br>נתראה ביום ראשון עם שירת הבריאה.</p></div>`;
    view.innerHTML = html;
    view.querySelectorAll("[data-open-friday]").forEach((b) =>
      b.addEventListener("click", () => openDay(friday)));
    return;
  }
  for (const sec of sections) {
    html += `<h3 class="section-title">${esc(sec.title)}</h3>`;
    if (sec.note) html += `<p class="hint">${esc(sec.note)}</p>`;
    if (sec.intro) {
      html += `<div class="row"><button class="btn btn-small" data-read-extra="${sec.id}:-2" type="button">📖 ${esc(sec.intro.label)}</button></div>`;
    }
    if (sec.portions.length) {
      const taken = sec.portions.filter((_, i) => claimList(data.claims[`${sec.id}:${i}`]).length).length;
      html += `<p class="progress">נלקחו ${taken} מתוך ${sec.portions.length} חלקים</p>
        <div class="progress-bar"><div class="progress-fill" style="width:${Math.round(taken / sec.portions.length * 100)}%"></div></div>
        <div class="portions">`;
      sec.portions.forEach((p, i) => {
        const key = `${sec.id}:${i}`;
        const list = claimList(data.claims[key]);
        const mine = list.some((c) => c.name === myName);
        html += `<div class="portion ${list.length ? (mine ? "mine" : "") : "free"}">
          <div>
            <div class="portion-label">${esc(p.label)}</div>
            <div class="portion-who">${list.length
              ? `נלקח על ידי ` + list.map((c) => `<strong>${esc(c.name)}</strong>${c.name === myName ? " (אתה)" : ""}`).join(", ")
              : `<span class="free-tag">פנוי</span>`}</div>
          </div>
          <div class="row" style="margin:0">
            <button class="btn btn-small" data-read="${sec.id}:${i}" type="button">📖 קרא</button>
            ${mine
              ? `<button class="btn btn-small" data-unclaim="${key}" type="button">בטל לקיחה</button>`
              : `<button class="btn btn-small btn-primary" data-claim="${key}" type="button">קח חלק</button>`}
          </div>
        </div>`;
      });
      html += `</div>`;
    } else if (sec.wholeRefs) {
      html += `<div class="row"><button class="btn btn-primary" data-read-whole="${sec.id}" type="button">📖 קרא את ${esc(sec.title)}</button></div>`;
    }
    if (sec.outro) {
      html += `<div class="row"><button class="btn btn-small" data-read-extra="${sec.id}:-3" type="button">📖 ${esc(sec.outro.label)}</button></div>`;
    }
    const labels = sec.statusLabels || { received: "קיבלתי", read: "קראתי ✅" };
    const myStatus = data.statuses[statusKey(sec.id, myName)] || {};
    html += `<div class="status-row">
      <button class="btn btn-small ${myStatus.received ? "btn-on" : ""}" data-status="${sec.id}:received" type="button">${esc(labels.received)}</button>
      <button class="btn btn-small ${myStatus.read ? "btn-on" : ""}" data-status="${sec.id}:read" type="button">${esc(labels.read)}</button>
    </div>`;
    const others = Object.entries(data.statuses)
      .filter(([k]) => k.startsWith(sec.id + "__"))
      .map(([, v]) => v);
    if (others.length) {
      html += `<ul class="status-list">` + others.map((s) =>
        `<li>${esc(s.name)}: ${s.received ? "קיבלתי ✓" : ""}${s.received && s.read ? " · " : ""}${s.read ? esc(labels.read) + " ✓" : ""}</li>`
      ).join("") + `</ul>`;
    }
  }
  html += `</div>`;
  view.innerHTML = html;

  view.querySelectorAll("[data-claim]").forEach((b) =>
    b.addEventListener("click", () => claimPortion(date, b.dataset.claim)));
  view.querySelectorAll("[data-unclaim]").forEach((b) =>
    b.addEventListener("click", () => unclaimPortion(date, b.dataset.unclaim)));
  view.querySelectorAll("[data-status]").forEach((b) =>
    b.addEventListener("click", () => {
      const [sectionId, field] = b.dataset.status.split(":");
      const cur = (currentData.statuses[statusKey(sectionId, myName)] || {})[field];
      setStatus(date, sectionId, field, !cur);
    }));
  view.querySelectorAll("[data-read]").forEach((b) =>
    b.addEventListener("click", () => {
      const [sectionId, idx] = b.dataset.read.split(":");
      openReader(date, sectionId, +idx);
    }));
  view.querySelectorAll("[data-read-extra]").forEach((b) =>
    b.addEventListener("click", () => {
      const [sectionId, idx] = b.dataset.readExtra.split(":");
      openReader(date, sectionId, +idx);
    }));
  view.querySelectorAll("[data-read-whole]").forEach((b) =>
    b.addEventListener("click", () => openReader(date, b.dataset.readWhole, -1)));
  view.querySelectorAll("[data-open-friday]").forEach((b) =>
    b.addEventListener("click", () => openDay(addDays(israelNow().date, -1))));
}

function renderCurrent() {
  if (currentTab === "history") { renderHistory(); return; }
  const date = dateForTab(currentTab);
  if (date !== currentDate) subscribeDay(date);
  else renderDay(date, currentData);
}
function subscribeDay(date) {
  currentDate = date;
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  if (offlineMode) {
    currentData = { claims: {}, statuses: {} };
    $("#day-view").innerHTML = `<div class="card"><p class="empty-note">אין חיבור. בדוק את האינטרנט ונסה שוב.</p></div>`;
    return;
  }
  if (demoMode) {
    currentData = demoLoad(date);
    renderDay(date, currentData);
    return;
  }
  $("#day-view").innerHTML = `<div class="card"><p class="empty-note">טוען…</p></div>`;
  unsubscribe = db.collection("days").doc(date).onSnapshot(
    (snap) => {
      currentData = sanitizeDayData(snap.exists ? snap.data() : { claims: {}, statuses: {} });
      if (currentTab !== "history") renderDay(date, currentData);
    },
    () => { $("#day-view").innerHTML =
      `<div class="card"><p class="empty-note">שגיאת חיבור ל-Firestore.<br>בדוק את ה-config ואת חוקי האבטחה (README).</p></div>`; }
  );
}

async function renderHistory() {
  const view = $("#history-view");
  view.innerHTML = `<div class="card"><p class="empty-note">טוען היסטוריה…</p></div>`;
  const today = israelNow().date;
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, -(i + 1)));
  const rows = [];
  for (const date of dates) {
    const wd = weekdayOf(date);
    const sections = SCHEDULE[wd] || [];
    let data = { claims: {}, statuses: {} };
    if (demoMode) data = demoLoad(date);
    else if (offlineMode) data = { claims: {}, statuses: {} };
    else {
      try {
        const snap = await db.collection("days").doc(date).get();
        if (snap.exists) data = snap.data();
      } catch { /* מתעלם מיום בודד */ }
    }
    const total = sections.reduce((s, sec) => s + sec.portions.length, 0);
    const taken = Object.keys(data.claims || {}).length;
    data = sanitizeDayData(data);
    const readCount = Object.values(data.statuses || {}).filter((s) => s && typeof s === "object" && s.read).length;
    rows.push({ date, wd, sections, total, taken, readCount });
  }
  view.innerHTML = rows.map((r) => `
    <button class="history-item" data-history="${r.date}" type="button">
      <span><span class="h-title">יום ${DAY_NAMES[r.wd]}</span> · ${prettyDate(r.date)}<br>
      <span class="h-meta">${r.sections.length ? r.sections.map((s) => esc(s.title)).join(" + ") : "אין קריאה"}</span></span>
      <span class="h-meta">${r.total ? `${r.taken}/${r.total} חלקים` : ""}${r.readCount ? `<br>${r.readCount} קראו` : ""}</span>
    </button>`).join("");
  view.querySelectorAll("[data-history]").forEach((b) =>
    b.addEventListener("click", () => {
      openDay(b.dataset.history);
      toast("צפייה ביום קודם — לחץ על לשונית כדי לחזור");
    }));
}

/* לשוניות */
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    currentTab = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach((t) =>
      t.setAttribute("aria-selected", t === tab ? "true" : "false"));
    $("#history-view").hidden = currentTab !== "history";
    $("#day-view").hidden = currentTab === "history";
    currentDate = null; // מאלץ טעינה מחדש של היום הנבחר
    renderCurrent();
  });
  tab.setAttribute("aria-selected", tab.dataset.tab === currentTab ? "true" : "false");
});

/* ---------- מסך קריאה (טקסטים מ-Sefaria) ---------- */
let readerState = null; // {date, section, index}
let fontSize = +(localStorage.getItem("reader-font") || 21);

function flattenText(node, out) {
  if (typeof node === "string") { if (node.trim()) out.push(node); }
  else if (Array.isArray(node)) node.forEach((n) => flattenText(n, out));
  return out;
}
function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  div.querySelectorAll("sup, .footnote, i.footnote").forEach((e) => e.remove());
  // מסירים טעמי מקרא (משאירים ניקוד) לקריאה נוחה
  return div.textContent.replace(/[\u0591-\u05AF]/g, "").replace(/\s+/g, " ").trim();
}
async function fetchSefaria(ref) {
  const cacheKey = "sefaria-" + ref;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch { /* ignore */ }
  let paragraphs = null, versionTitle = "", license = "";
  // API v3
  try {
    const r = await fetch(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=hebrew`);
    if (r.ok) {
      const j = await r.json();
      const v = (j.versions || []).find((x) => /hebrew|he/i.test(x.language || "")) || (j.versions || [])[0];
      if (v) {
        paragraphs = flattenText(v.text, []).map(stripHtml).filter(Boolean);
        versionTitle = v.versionTitle || "";
        license = v.license || "";
      }
    }
  } catch { /* נופל ל-API הישן */ }
  if (!paragraphs || !paragraphs.length) {
    const r = await fetch(`https://www.sefaria.org/api/texts/${encodeURIComponent(ref)}?context=0&commentary=0`);
    if (!r.ok) throw new Error("sefaria " + r.status);
    const j = await r.json();
    paragraphs = flattenText(j.he, []).map(stripHtml).filter(Boolean);
    versionTitle = j.heVersionTitle || "";
    license = j.heLicense || "";
  }
  if (!paragraphs.length) throw new Error("empty");
  const result = { paragraphs, versionTitle, license };
  try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch { /* מטמון מלא */ }
  return result;
}

function ensureReaderDom() {
  if ($("#reader")) return;
  const el = document.createElement("div");
  el.id = "reader";
  el.className = "reader";
  el.hidden = true;
  el.innerHTML = `
    <div class="reader-bar">
      <button class="btn btn-small" id="reader-close" type="button">✕ סגירה</button>
      <div class="reader-title" id="reader-title"></div>
      <div class="row" style="margin:0">
        <button class="btn btn-small" id="font-minus" type="button" aria-label="הקטן גופן">א−</button>
        <button class="btn btn-small" id="font-plus" type="button" aria-label="הגדל גופן">א+</button>
      </div>
    </div>
    <div class="reader-body" id="reader-body"></div>
    <div class="reader-foot">
      <button class="btn" id="reader-prev" type="button">→ חלק קודם</button>
      <button class="btn btn-primary" id="reader-done" type="button">קראתי ✅</button>
      <button class="btn" id="reader-next" type="button">חלק הבא ←</button>
    </div>`;
  document.body.appendChild(el);
  $("#reader-close").addEventListener("click", closeReader);
  $("#font-plus").addEventListener("click", () => setFont(fontSize + 2));
  $("#font-minus").addEventListener("click", () => setFont(fontSize - 2));
  $("#reader-prev").addEventListener("click", () => moveReader(-1));
  $("#reader-next").addEventListener("click", () => moveReader(1));
  $("#reader-done").addEventListener("click", async () => {
    if (!readerState) return;
    const ok = await setStatus(readerState.date, readerState.section.id, "read", true);
    if (ok) toast("סומן: קראתי ✅");
  });
}
function setFont(px) {
  fontSize = Math.min(34, Math.max(15, px));
  localStorage.setItem("reader-font", String(fontSize));
  const body = $("#reader-body");
  if (body) body.style.fontSize = fontSize + "px";
}
function closeReader() {
  const el = $("#reader");
  if (el) el.hidden = true;
  document.body.style.overflow = "";
  readerState = null;
}
function moveReader(delta) {
  if (!readerState) return;
  const next = readerState.index + delta;
  if (next < 0 || next >= readerState.section.portions.length) return;
  openReader(readerState.date, readerState.section.id, next);
}
async function openReader(date, sectionId, index) {
  ensureReaderDom();
  const wd = weekdayOf(date);
  const section = (SCHEDULE[wd] || []).find((s) => s.id === sectionId);
  if (!section) return;
  readerState = { date, section, index };
  const isWhole = index < 0;
  const extra = index === -2 ? section.intro : index === -3 ? section.outro : null;
  const portion = isWhole ? null : section.portions[index];
  const refs = extra ? [] : isWhole ? section.wholeRefs : portion.refs;
  const title = extra ? `${section.title} — ${extra.label}`
    : isWhole ? section.wholeLabel : `${section.title} — ${portion.label}`;
  $("#reader-title").textContent = title;
  $("#reader-prev").disabled = isWhole || index <= 0;
  $("#reader-next").disabled = isWhole || index >= section.portions.length - 1;
  const body = $("#reader-body");
  body.style.fontSize = fontSize + "px";
  body.innerHTML = `<p class="empty-note">טוען טקסט מ-Sefaria…</p>`;
  $("#reader").hidden = false;
  document.body.style.overflow = "hidden";
  body.scrollTop = 0;
  try {
    const blocks = extra ? extra.blocks
      : [{ refs }];
    const rendered = [];
    let firstRef = null, versionTitle = "", license = "";
    for (const block of blocks) {
      let html = "";
      if (block.heading) html += `<h4 class="reader-ref">${esc(block.heading)}</h4>`;
      if (block.paragraphs) {
        html += block.paragraphs.map((p) => `<p class="reader-p">${esc(p)}</p>`).join("");
      }
      for (const ref of block.refs || []) {
        const got = await fetchSefaria(ref);
        if (!firstRef) { firstRef = ref; versionTitle = got.versionTitle; license = got.license; }
        if ((block.refs || []).length > 1)
          html += `<h4 class="reader-ref">${esc(/^Psalms\.(\d+)$/.test(ref) ? `תהילים פרק ${hebrewNumeral(Number(ref.split(".")[1]))}` : ref.replace(/_/g, " "))}</h4>`;
        html += got.paragraphs.map((p) => `<p class="reader-p">${esc(p)}</p>`).join("");
      }
      rendered.push(html);
    }
    if (!readerState || readerState.section.id !== sectionId || readerState.index !== index) return;
    body.innerHTML =
      (section.note ? `<p class="reader-note">${esc(section.note)}</p>` : "") +
      rendered.join("") +
      `<div class="reader-credit">
         ${firstRef ? `טקסט תהילים/פרק שירה: <a href="https://www.sefaria.org/${esc(firstRef)}" target="_blank" rel="noopener">Sefaria.org</a>
         ${versionTitle ? `· מהדורה: ${esc(versionTitle)}` : ""}
         ${license ? `· רישיון: ${esc(license)}` : ""}<br>` : ""}
       </div>`;
  } catch (e) {
    body.innerHTML = `<p class="empty-note">לא הצלחתי לטעון את הטקסט.<br>
      בדוק חיבור לאינטרנט, או קרא ישירות ב־
      <a href="${esc(section.source ? section.source.url : "https://www.sefaria.org/" + refs[0])}" target="_blank" rel="noopener">המקור</a>.</p>`;
  }
}

/* ---------- התראות Push ---------- */
async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("firebase-messaging-sw.js", { scope: "./" });
  } catch (e) {
    console.warn("SW register failed", e);
    return null;
  }
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function updateNotifyUi() {
  const btn = $("#notify-btn");
  const status = $("#notify-status");
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    btn.disabled = true;
    status.textContent = "הדפדפן הזה לא תומך בהתראות. באייפון: הוסף למסך הבית ופתח מהאייקון.";
    return;
  }
  if (Notification.permission === "granted") {
    btn.textContent = "התזכורות פעילות ✅";
    status.textContent = "תקבל תזכורת ב־19:00 לקריאת מחר וב־12:00 תזכורת לסמן קראתי.";
  } else if (Notification.permission === "denied") {
    btn.disabled = true;
    status.textContent = "ההתראות חסומות בהגדרות הדפדפן/הטלפון. אפשר לשחרר בהגדרות האתר.";
  }
}
let onMessageBound = false;
async function syncToken() {
  if (offlineMode) return false;
  if (demoMode || !cfg.vapidKey || String(cfg.vapidKey).startsWith("PASTE_")) return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return false;
  if (Notification.permission !== "granted" || !firebase.messaging.isSupported()) return false;
  if (!(await registerServiceWorker())) return false;
  const registration = await navigator.serviceWorker.ready;
  const messaging = firebase.messaging();
  const token = await messaging.getToken({ vapidKey: cfg.vapidKey, serviceWorkerRegistration: registration });
  if (!token) return false;
  const id = await sha256Hex(token);
  await db.collection("tokens").doc(id).set({
    token, name: myName || "",
    userAgent: navigator.userAgent.slice(0, 200), updatedAt: Date.now(),
  });
  localStorage.setItem("fcm-token-id", id);
  if (!onMessageBound) {
    onMessageBound = true;
    messaging.onMessage((payload) => {
      const d = payload.data || {};
      const title = d.title || "תזכורת קריאה 📖";
      const body = d.body || "";
      toast(`${title} — ${body}`);
      if ("serviceWorker" in navigator && Notification.permission === "granted") {
        navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, {
          body,
          icon: "icons/icon-192.png",
          badge: "icons/badge2.png",
          tag: "reading-reminder",
          renotify: true,
          dir: "rtl",
          lang: "he",
          vibrate: [200, 100, 200, 100, 400],
          data: { url: d.url || "./index.html" },
        })).catch(console.warn);
      }
    });
  }
  return true;
}
$("#notify-btn").addEventListener("click", async () => {
  if (offlineMode) { toast("אין חיבור, נסה שוב"); return; }
  if (demoMode || !cfg.vapidKey || String(cfg.vapidKey).startsWith("PASTE_")) {
    toast("עדיין לא הוגדר Firebase/VAPID בקובץ config.js (README שלבים 1–3)");
    return;
  }
  if (!("Notification" in window) || !firebase.messaging.isSupported()) {
    toast("הדפדפן לא תומך בהתראות Push. באייפון פתח מהאייקון במסך הבית.");
    return;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") { updateNotifyUi(); toast("לא אושרו התראות"); return; }
    if (await syncToken()) {
      updateNotifyUi();
      toast("התזכורות הופעלו ✅");
    } else {
      toast("לא התקבל טוקן התראות, נסה שוב");
    }
  } catch (e) {
    console.error(e);
    toast("שגיאה בהפעלת התזכורות. בדוק VAPID ושהאתר ב-HTTPS.");
  }
});

/* ---------- התקנת PWA ---------- */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  $("#install-btn").hidden = false;
});
$("#install-btn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $("#install-btn").hidden = true;
});

/* ---------- אתחול ---------- */
if (demoMode) $("#demo-banner").hidden = false;
if (offlineMode) {
  const b = $("#demo-banner");
  b.innerHTML = "⚠️ <strong>אין חיבור:</strong> לא נטענו ספריות Firebase (אולי אין אינטרנט). הסימונים לא יישמרו עד שיהיה חיבור — נסה לרענן.";
  b.hidden = false;
}
updateNotifyUi();
registerServiceWorker();
syncToken().catch(console.warn);
renderCurrent();
// רענון כשחוזרים לאפליקציה (למשל אחרי 19:00 הלשונית מתחלפת למחר)
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && currentTab !== "history") {
    currentDate = null;
    renderCurrent();
  }
});
