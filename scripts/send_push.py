#!/usr/bin/env python3
"""שליחת תזכורות Push לקבוצת הקריאה דרך Firebase Cloud Messaging.

רץ מ-GitHub Actions כל 15 דקות; הסקריפט בודק את השעה ב-Asia/Jerusalem
(כך שעון קיץ/חורף מטופל אוטומטית) ושולח רק בחלונות הנכונים:
  * 19:00 בימים א׳–ה׳  -> תזכורת לקריאת מחר (ב׳–ו׳)
  * 09:00 ביום שישי     -> ספר דברים
  * 12:00 בימים א׳–ו׳   -> "מי כבר קרא?"
בשבת לא נשלח כלום; במוצאי שבת 21:00 תזכורת לסימון קראתי על ספר דברים.

הגנת כפילות: מסמך sent/{תאריך-חלון} ב-Firestore נוצר לפני השליחה;
אם כבר קיים, לא שולחים שוב (גם אם ה-workflow רץ פעמיים).

סוד: FIREBASE_SERVICE_ACCOUNT_JSON — תוכן קובץ ה-Service Account
מ-Firebase, כ-GitHub Secret. לעולם לא בקוד/בריפו.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Asia/Jerusalem")

# weekday של פייתון: שני=0 ... ראשון=6. ממירים ליום קריאה: ראשון=0..שבת=6
READING_TITLES = {
    0: "שירת הבריאה",
    1: "איגרת הרמב״ן",
    2: "פרשת בלק",
    3: "תיקון הנפש",
    4: "תיקון הכללי",
    5: "שיר השירים + ספר דברים",
}
DAY_NAMES = {0: "ראשון", 1: "שני", 2: "שלישי", 3: "רביעי", 4: "חמישי", 5: "שישי"}

# ימי טוב בישראל 2027 — לא שולחים תזכורות (כמו שבת).
# לעדכן מדי שנה: פסח א׳/ז׳, שבועות, ראש השנה א׳/ב׳, יום כיפור,
# סוכות א׳, שמיני עצרת/שמחת תורה.
HOLIDAYS_2027 = {
    "2027-04-22", "2027-04-28",  # פסח
    "2027-06-11",                # שבועות
    "2027-10-02", "2027-10-03",  # ראש השנה
    "2027-10-11",                # יום כיפור
    "2027-10-16",                # סוכות
    "2027-10-23",                # שמיני עצרת
}
# ערבי חג: תזכורת הערב (19:00) כבר בתוך החג — לא שולחים אותה.
HOLIDAY_EVES_2027 = {"2027-04-21", "2027-06-10", "2027-10-10"}


def reading_weekday(dt: datetime) -> int:
    """ראשון=0 ... שבת=6"""
    return (dt.weekday() + 1) % 7


def in_window(now: datetime, hour: int) -> bool:
    """חלון של שעתיים מהשעה העגולה, עם סבילות 5 דקות קדימה
    (הרצה שהופעלה דקה מוקדם, למשל 15:59, עדיין נתפסת)."""
    m = now.hour * 60 + now.minute
    return hour * 60 - 5 <= m < hour * 60 + 120


def decide_slot(now: datetime):
    """מחזיר (slot_id, title, body) או None אם עכשיו לא זמן תזכורת."""
    wd = reading_weekday(now)
    date = now.strftime("%Y-%m-%d")
    if date in HOLIDAYS_2027:
        return None
    # חלון של שעתיים לכל תזכורת: GitHub מעכב/מדלג על ריצות מתוזמנות,
    # והגנת הכפילות ב-Firestore מונעת שליחה כפולה בתוך החלון.
    if in_window(now, 19) and wd in (0, 1, 2, 3, 4) and date not in HOLIDAY_EVES_2027:  # א׳–ה׳ בערב -> מחר ב׳–ו׳
        tomorrow = wd + 1
        return (
            f"{date}-evening",
            f"מחר יום {DAY_NAMES[tomorrow]}: {READING_TITLES[tomorrow]} 📖",
            "היכנסו לאפליקציה, קחו חלק וסמנו קיבלתי.",
        )
    if in_window(now, 9) and wd == 5:  # שישי בבוקר
        return (
            f"{date}-friday",
            "יום שישי: ספר דברים 📖",
            "היכנסו לאפליקציה, קחו פרשה וסמנו קיבלתי. גם שיר השירים היום.",
        )
    if in_window(now, 21) and wd == 6:  # מוצאי שבת -> סימון קראתי על ספר דברים של שישי
        return (
            f"{date}-motzei-shabbat",
            "מוצאי שבת: ספר דברים 📖",
            "מי שקרא בשבת, סמנו קראתי ✅ באפליקציה.",
        )
    if in_window(now, 16) and wd in (0, 1, 2, 3, 4):  # אישית א׳–ה׳ בלבד; בשישי עלולה ליפול בשבת בחורף
        return (
            f"{date}-personal",
            f"עוד לא סימנת קראתי: {READING_TITLES[wd]} 📖",
            "תזכורת אישית — סמן קראתי ✅ באפליקציה.",
        )
    if in_window(now, 12) and wd in (0, 1, 2, 3, 4, 5):  # א׳–ו׳ בצהריים
        return (
            f"{date}-noon",
            f"תזכורת קריאה יומית: {READING_TITLES[wd]}",
            "מי כבר קרא? סמנו קראתי ✅ באפליקציה.",
        )
    return None


def forced_slot(kind: str, now: datetime):
    """חלון ידני לבדיקה מה-workflow_dispatch."""
    wd = reading_weekday(now)
    stamp = now.strftime("%Y-%m-%d-%H%M%S")
    if kind == "test":
        return (f"test-{stamp}", "בדיקת תזכורת 📖",
                "אם קיבלת את זה, ההתראות עובדות!")
    if kind == "evening":
        tomorrow = (wd + 1) % 7
        title = READING_TITLES.get(tomorrow, "קריאה")
        return (f"manual-{stamp}", f"מחר: {title} 📖",
                "היכנסו לאפליקציה, קחו חלק וסמנו קיבלתי.")
    if kind == "noon":
        title = READING_TITLES.get(wd, "קריאה יומית")
        return (f"manual-{stamp}", f"תזכורת קריאה יומית: {title}",
                "מי כבר קרא? סמנו קראתי ✅ באפליקציה.")
    if kind == "friday":
        return (f"manual-{stamp}", "יום שישי: ספר דברים 📖",
                "היכנסו לאפליקציה, קחו פרשה וסמנו קיבלתי.")
    return None


def init_firebase():
    import firebase_admin
    from firebase_admin import credentials, firestore

    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    if not raw:
        sys.exit("חסר FIREBASE_SERVICE_ACCOUNT_JSON (GitHub Secret). ראה README שלב 5.")
    try:
        info = json.loads(raw)
    except json.JSONDecodeError:
        sys.exit("FIREBASE_SERVICE_ACCOUNT_JSON אינו JSON תקין — הדבק את כל תוכן הקובץ.")
    firebase_admin.initialize_app(credentials.Certificate(info))
    return firestore.client()


def main() -> int:
    parser = argparse.ArgumentParser(description="שליחת תזכורות קריאה")
    parser.add_argument("--slot", default="auto",
                        choices=["auto", "evening", "noon", "friday", "test"],
                        help="auto = לפי השעה בישראל; השאר לבדיקה ידנית")
    parser.add_argument("--dry-run", action="store_true",
                        help="רק להדפיס מה היה נשלח, בלי Firebase")
    args = parser.parse_args()

    now = datetime.now(TZ)
    slot = decide_slot(now) if args.slot == "auto" else forced_slot(args.slot, now)
    print(f"עכשיו בישראל: {now:%Y-%m-%d %H:%M} (יום קריאה {reading_weekday(now)})")
    if slot is None:
        print("לא זמן תזכורת — לא שולחים כלום.")
        return 0
    slot_id, title, body = slot
    print(f"חלון: {slot_id}\nכותרת: {title}\nגוף: {body}")
    if args.dry_run:
        print("(dry-run, לא נשלח)")
        return 0

    from firebase_admin import messaging

    db = init_firebase()

    # הגנת כפילות: יצירת מסמך החלון; אם קיים — כבר נשלח.
    from google.api_core.exceptions import AlreadyExists

    sent_ref = db.collection("sent").document(slot_id)
    try:
        sent_ref.create({"title": title, "at": now.isoformat()})
    except AlreadyExists:
        print(f"החלון {slot_id} כבר נשלח — מדלגים.")
        return 0

    sent_ok = 0
    dead = []
    try:
        token_docs = list(db.collection("tokens").stream())
        if slot_id.endswith("-personal"):
            day = db.collection("days").document(now.strftime("%Y-%m-%d")).get()
            statuses = (day.to_dict() or {}).get("statuses", {}) if day.exists else {}
            if not isinstance(statuses, dict):
                statuses = {}
            read_names = {s.get("name") for s in statuses.values()
                          if isinstance(s, dict) and s.get("read")
                          and isinstance(s.get("name"), str)}
            token_docs = [d for d in token_docs
                          if isinstance(d.to_dict().get("name"), str)
                          and d.to_dict().get("name")
                          and d.to_dict().get("name") not in read_names]
            print(f"תזכורת אישית: {len(read_names)} סימנו קראתי, שולחים ל-{len(token_docs)} שלא סימנו.")
        tokens = [(d.id, d.to_dict().get("token")) for d in token_docs]
        tokens = [(doc_id, t) for doc_id, t in tokens if isinstance(t, str) and t]
        if not tokens:
            print("אין טוקנים רשומים עדיין — אף אחד לא הפעיל תזכורות באפליקציה.")
            sent_ref.delete()
            return 0
        print(f"שולחים ל-{len(tokens)} מכשירים…")

        app_url = os.environ.get("APP_URL", "").strip()
        link = app_url if app_url.startswith("https://") else None
        webpush = messaging.WebpushConfig(
            headers={"Urgency": "high"},
            fcm_options=messaging.WebpushFCMOptions(link=link) if link else None,
        )

        for i in range(0, len(tokens), 500):  # מגבלת FCM למנה
            batch = tokens[i:i + 500]
            message = messaging.MulticastMessage(
                tokens=[t for _, t in batch],
                # data-only: ה-service worker מציג פעם אחת (עם אייקון/רטט)
                data={"title": title, "body": body, "url": app_url or "./index.html"},
                webpush=webpush,
            )
            response = messaging.send_each_for_multicast(message)
            sent_ok += response.success_count
            for (doc_id, _), result in zip(batch, response.responses):
                if not result.success:
                    print(f"  נכשל {doc_id[:8]}…: {result.exception}")
                    if isinstance(result.exception, (messaging.UnregisteredError,
                                                     messaging.SenderIdMismatchError)):
                        dead.append(doc_id)
        for doc_id in dead:
            db.collection("tokens").document(doc_id).delete()
    except Exception:
        if sent_ok == 0:
            sent_ref.delete()
        raise
    if sent_ok == 0:
        sent_ref.delete()
        print("אף מכשיר לא קיבל — מחקנו את סימון החלון כדי לנסות שוב בריצה הבאה.")
    print(f"נשלח בהצלחה ל-{sent_ok}, נוקו {len(dead)} טוקנים מתים.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
