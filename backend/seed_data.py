import json, random, hashlib
from datetime import datetime, timedelta, timezone
from database import SessionLocal, create_tables, ThreatFeed, BreachRecord, IOCRecord, WatchlistItem, User

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

THREAT_SOURCES = [
    "BreachForums", "RaidForums_Mirror", "XSSboard", "Exploit.in",
    "DarkLeak_Channel", "Telegram_CyberGang", "PasteBin_Dark",
    "HiddenWiki_Listing", "AlphaBay_Remnant", "Genesis_Market_Clone"
]

CATEGORIES = ["credentials", "malware", "exploit", "fraud", "phishing"]
SEVERITIES = ["critical", "high", "medium", "low"]
SEVERITY_WEIGHTS = [0.15, 0.30, 0.35, 0.20]

GEO_DATA = [
    ("Russia", 55.75, 37.62), ("China", 39.91, 116.39), ("North Korea", 39.03, 125.75),
    ("Iran", 35.69, 51.39), ("Brazil", -23.55, -46.63), ("Nigeria", 6.52, 3.38),
    ("Ukraine", 50.45, 30.52), ("Romania", 44.43, 26.10), ("Vietnam", 21.02, 105.84),
    ("India", 28.61, 77.21), ("USA", 37.09, -95.71), ("Germany", 52.52, 13.40),
    ("Netherlands", 52.37, 4.89), ("Unknown", 0.0, 0.0)
]

THREAT_TEMPLATES = {
    "credentials": [
        "FRESH COMBO LIST - {count}K Email:Pass - {target} users - checked {date}",
        "LEAKED DB DUMP - {target} - {count}M records - emails, bcrypt hashes, DOB",
        "STEALER LOGS - {count}K accounts - {target} corp - includes session cookies",
        "HQ COMBOLIST - {count}K valid hits - {target} premium accounts",
    ],
    "malware": [
        "NEW RAT v{ver} - Full featured - AV bypass - {count} victims active",
        "RANSOMWARE BUILDER - {target} variant - double extortion module included",
        "INFOSTEALER UPDATE - now grabs {target} tokens + crypto wallets + 2FA seeds",
        "BOTNET C2 PANEL - {count}K bots - DDoS + keylog + cam access",
    ],
    "exploit": [
        "0DAY EXPLOIT - {target} CVE-202{ver}-{count} - pre-auth RCE - $15k",
        "SQLMAP BYPASS - {target} WAF evasion kit - tested on live targets",
        "PRIV ESC PACK - Windows {target} - kernel exploit chain - unpatched",
        "WEBSHELL PACK - {count} shells - PHP/ASPX - FUD bypass - {target}",
    ],
    "fraud": [
        "FULLZ PACK - {count}K SSN+DOB+DL - {target} state - fresh 2024",
        "CC DUMP+PIN - {count}K cards - {target} bank - track 1&2 included",
        "MONEY MULE NETWORK - {target} - instant cashout - 60/40 split",
        "FAKE ID TEMPLATES - {target} - driver license + passport - editable PSD",
    ],
    "phishing": [
        "PHISHING KIT - {target} - 2FA bypass - real-time panel - antibot",
        "SCAMPAGE v{ver} - {target} bank clone - valid SSL cert included",
        "EMAIL SPAMMER - {count}K mailbox access - {target} corp domain - SPF bypass",
        "VISHING SCRIPT - {target} - IVR system clone - call recording panel",
    ]
}

TARGETS = ["Google", "Microsoft", "Netflix", "PayPal", "Amazon", "Facebook", "LinkedIn",
           "GitHub", "Binance", "Coinbase", "Chase Bank", "Wells Fargo", "Okta",
           "Salesforce", "Cloudflare", "Twilio", "LastPass", "T-Mobile", "AT&T"]

BREACH_TYPES = ["Database Leak", "Credential Stuffing", "Ransomware", "Insider Threat",
                "API Exploit", "Phishing Campaign", "Supply Chain Attack", "Zero-Day Exploit"]

BREACH_COMPANIES = [
    {"entity": "TechCorp Global", "records": 4200000, "types": ["emails", "passwords", "phone numbers"]},
    {"entity": "MediHealth Systems", "records": 890000, "types": ["SSN", "medical records", "DOB", "insurance"]},
    {"entity": "FinanceHub Pro", "records": 2100000, "types": ["credit cards", "bank accounts", "SSN"]},
    {"entity": "EduLearn Platform", "records": 670000, "types": ["emails", "passwords", "student IDs"]},
    {"entity": "RetailMart Online", "records": 3500000, "types": ["emails", "addresses", "payment info"]},
    {"entity": "CloudStore Inc", "records": 1200000, "types": ["API keys", "access tokens", "emails"]},
    {"entity": "GovPortal Services", "records": 5100000, "types": ["SSN", "passport numbers", "addresses"]},
    {"entity": "CryptoExchange X", "records": 980000, "types": ["emails", "2FA seeds", "wallet addresses"]},
    {"entity": "SocialNet App", "records": 7200000, "types": ["emails", "passwords", "private messages"]},
    {"entity": "LogisticsPro Corp", "records": 340000, "types": ["employee records", "salary data", "contracts"]},
]

IOC_SAMPLES = [
    {"value": "185.220.101.47", "ioc_type": "ip", "score": 97.5, "country": "Russia", "tags": ["tor_exit", "scanner", "botnet_c2"]},
    {"value": "45.142.212.100", "ioc_type": "ip", "score": 92.0, "country": "Netherlands", "tags": ["phishing_host", "bulletproof_hosting"]},
    {"value": "malware-payload.xyz", "ioc_type": "domain", "score": 99.0, "country": "Unknown", "tags": ["malware_distribution", "c2_server"]},
    {"value": "login-secure-verify.com", "ioc_type": "domain", "score": 88.5, "country": "China", "tags": ["phishing", "credential_harvester"]},
    {"value": "admin@darkforum.onion", "ioc_type": "email", "score": 95.0, "country": "Unknown", "tags": ["dark_web_operator", "fraud"]},
    {"value": "d41d8cd98f00b204e9800998ecf8427e", "ioc_type": "hash", "score": 89.0, "country": "Unknown", "tags": ["ransomware", "emotet_variant"]},
    {"value": "b94f6f125c79e3a5ffaa826f584c10d7", "ioc_type": "hash", "score": 94.5, "country": "Unknown", "tags": ["infostealer", "redline"]},
    {"value": "update-windows-patch.net", "ioc_type": "domain", "score": 91.0, "country": "Romania", "tags": ["malware_dropper", "fake_update"]},
    {"value": "195.54.160.149", "ioc_type": "ip", "score": 85.0, "country": "Ukraine", "tags": ["spam_source", "credential_stuffing"]},
    {"value": "paypal-secure-login.tk", "ioc_type": "domain", "score": 98.0, "country": "Nigeria", "tags": ["phishing", "financial_fraud"]},
    {"value": "77.91.124.55", "ioc_type": "ip", "score": 78.0, "country": "Iran", "tags": ["apt_infrastructure", "spear_phishing"]},
    {"value": "stealer-build@protonmail.com", "ioc_type": "email", "score": 87.0, "country": "Unknown", "tags": ["malware_author", "infostealer_sale"]},
    {"value": "https://cdn-update.store/payload.exe", "ioc_type": "url", "score": 96.0, "country": "Russia", "tags": ["malware_download", "drive_by"]},
    {"value": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4", "ioc_type": "hash", "score": 82.0, "country": "Unknown", "tags": ["trojan", "banking_malware"]},
    {"value": "203.0.113.195", "ioc_type": "ip", "score": 73.0, "country": "North Korea", "tags": ["apt_lazarus", "crypto_theft"]},
]

def random_date(days_back=30):
    return datetime.now(timezone.utc) - timedelta(
        days=random.randint(0, days_back),
        hours=random.randint(0, 23),
        minutes=random.randint(0, 59)
    )

def seed_database():
    create_tables()
    db = SessionLocal()

    # Clear existing data
    db.query(ThreatFeed).delete()
    db.query(BreachRecord).delete()
    db.query(IOCRecord).delete()
    db.query(WatchlistItem).delete()
    db.query(User).delete()

    # Seed demo user
    db.add(User(
        email="analyst@shadowtrace.io",
        username="analyst",
        password_hash=hash_password("shadow2024"),
        role="admin"
    ))

    # Seed threat feeds (150 entries)
    for i in range(150):
        cat = random.choices(CATEGORIES, weights=[0.35, 0.25, 0.20, 0.12, 0.08])[0]
        sev = random.choices(SEVERITIES, weights=SEVERITY_WEIGHTS)[0]
        geo = random.choice(GEO_DATA)
        template = random.choice(THREAT_TEMPLATES[cat])
        content = template.format(
            count=random.randint(10, 9999),
            target=random.choice(TARGETS),
            date=random_date(7).strftime("%Y-%m-%d"),
            ver=f"{random.randint(1,9)}.{random.randint(0,9)}"
        )
        iocs = json.dumps([f"{random.randint(100,255)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}"])
        db.add(ThreatFeed(
            source=random.choice(THREAT_SOURCES),
            content=content,
            category=cat,
            severity=sev,
            iocs=iocs,
            timestamp=random_date(30),
            country=geo[0],
            latitude=geo[1] + random.uniform(-2, 2),
            longitude=geo[2] + random.uniform(-2, 2)
        ))

    # Seed breach records
    for b in BREACH_COMPANIES:
        db.add(BreachRecord(
            entity=b["entity"],
            breach_type=random.choice(BREACH_TYPES),
            severity=random.choices(SEVERITIES, weights=SEVERITY_WEIGHTS)[0],
            source=random.choice(THREAT_SOURCES),
            records_exposed=b["records"],
            data_types=json.dumps(b["types"]),
            detected_at=random_date(90),
            description=f"Unauthorized access detected exposing {b['records']:,} records including {', '.join(b['types'][:2])}."
        ))

    # Seed IOC records
    for ioc in IOC_SAMPLES:
        db.add(IOCRecord(
            value=ioc["value"],
            ioc_type=ioc["ioc_type"],
            reputation_score=ioc["score"],
            country=ioc["country"],
            whois_info=json.dumps({"registrar": "Anonymous Registrar", "created": "2023-01-15", "expires": "2025-01-15"}),
            threat_tags=json.dumps(ioc["tags"]),
            first_seen=random_date(180),
            last_seen=random_date(7)
        ))

    # Seed watchlist
    for kw in ["acmecorp.com", "ACME Corporation", "acmecorp", "@acmecorp.com"]:
        db.add(WatchlistItem(user_id=1, keyword=kw, item_type="brand", alert_count=random.randint(0, 12)))

    db.commit()
    db.close()
    print("Database seeded successfully!")

if __name__ == "__main__":
    seed_database()
