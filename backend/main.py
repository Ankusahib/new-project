import json, re, random, hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, status, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
import jwt as pyjwt
import asyncio
import shutil
from pathlib import Path

from database import get_db, create_tables, User, ThreatFeed, BreachRecord, IOCRecord, WatchlistItem, Report
from scanner import YaraScanner
from external_api import ExternalIntelligence
from ai_service import ai_engine
from pydantic import BaseModel

scanner = YaraScanner()
intel = ExternalIntelligence()
UPLOAD_DIR = Path("temp_uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="ShadowTrace API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed
SECRET_KEY = "shadowtrace-secret-2024-ultra-secure"
ALGORITHM = "HS256"
security = HTTPBearer()

# ── Auth helpers ──────────────────────────────────────────────────────────────
def create_token(data: dict):
    payload = data.copy()
    payload["exp"] = datetime.now(timezone.utc) + timedelta(hours=24)
    return pyjwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    try:
        payload = pyjwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user = db.query(User).filter(User.id == payload["sub"]).first()
        if not user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

# ── Entity extractor ──────────────────────────────────────────────────────────
def extract_iocs(text: str) -> dict:
    return {
        "ips": re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', text),
        "emails": re.findall(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+', text),
        "domains": re.findall(r'\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|io|xyz|tk|onion)\b', text),
        "hashes": re.findall(r'\b[a-fA-F0-9]{32,64}\b', text),
        "urls": re.findall(r'https?://[^\s<>"{}|\\^`\[\]]+', text),
    }

def score_severity(text: str, category: str) -> float:
    base = {"critical": 90, "high": 70, "medium": 45, "low": 20}
    keywords = ["0day", "zero-day", "critical", "rce", "pre-auth", "admin", "root", "nation-state"]
    score = base.get(category, 50)
    for kw in keywords:
        if kw in text.lower():
            score = min(100, score + 5)
    return round(score, 1)

# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
def startup():
    create_tables()

# ── Auth endpoints ────────────────────────────────────────────────────────────
@app.post("/api/auth/register")
def register(body: dict, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body["email"]).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=body["email"],
        username=body["username"],
        password_hash=hash_password(body["password"]),
        role="analyst"
    )
    db.add(user); db.commit(); db.refresh(user)
    return {"token": create_token({"sub": str(user.id), "role": user.role}), "username": user.username, "role": user.role}

@app.post("/api/auth/login")
def login(body: dict, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body["email"]).first()
    if not user or not verify_password(body["password"], user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"token": create_token({"sub": str(user.id), "role": user.role}), "username": user.username, "role": user.role}
@app.get("/api/users/me")
def get_profile(user: User = Depends(get_current_user)):
    return {
        "email": user.email,
        "username": user.username,
        "role": user.role,
        "avatar_url": user.avatar_url,
        "bio": user.bio,
        "job_title": user.job_title,
        "slack_webhook": user.slack_webhook
    }

@app.put("/api/users/me")
def update_profile(body: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.avatar_url = body.get("avatar_url", user.avatar_url)
    user.bio = body.get("bio", user.bio)
    user.job_title = body.get("job_title", user.job_title)
    user.slack_webhook = body.get("slack_webhook", user.slack_webhook)
    if "password" in body and body["password"]:
        user.password_hash = hash_password(body["password"])
    db.commit()
    return {"message": "Profile updated successfully"}


# ── Dashboard ─────────────────────────────────────────────────────────────────
@app.get("/api/dashboard")
def get_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    total_threats = db.query(ThreatFeed).count()
    critical_count = db.query(ThreatFeed).filter(ThreatFeed.severity == "critical").count()
    active_iocs = db.query(IOCRecord).count()
    breach_count = db.query(BreachRecord).count()

    threat_score = min(100, int((critical_count / max(total_threats, 1)) * 100 * 2.5))

    by_category = db.query(ThreatFeed.category, func.count(ThreatFeed.id)).group_by(ThreatFeed.category).all()
    by_severity = db.query(ThreatFeed.severity, func.count(ThreatFeed.id)).group_by(ThreatFeed.severity).all()

    recent_feeds = db.query(ThreatFeed).order_by(desc(ThreatFeed.timestamp)).limit(8).all()
    map_points = db.query(ThreatFeed).filter(ThreatFeed.latitude != 0).limit(80).all()

    # 30-day trend
    trend = []
    for i in range(29, -1, -1):
        day = datetime.utcnow() - timedelta(days=i)
        count = db.query(ThreatFeed).filter(
            func.date(ThreatFeed.timestamp) == day.date()
        ).count()
        trend.append({"date": day.strftime("%b %d"), "count": count})

    return {
        "threat_score": threat_score,
        "total_threats": total_threats,
        "critical_count": critical_count,
        "active_iocs": active_iocs,
        "breach_count": breach_count,
        "by_category": [{"category": r[0], "count": r[1]} for r in by_category],
        "by_severity": [{"severity": r[0], "count": r[1]} for r in by_severity],
        "recent_feeds": [{"id": f.id, "source": f.source, "content": f.content, "category": f.category,
                           "severity": f.severity, "timestamp": f.timestamp.isoformat(), "country": f.country} for f in recent_feeds],
        "map_points": [{"lat": p.latitude, "lng": p.longitude, "country": p.country,
                         "severity": p.severity, "category": p.category} for p in map_points],
        "trend": trend,
    }

# ── Threat Feed ───────────────────────────────────────────────────────────────
@app.get("/api/feed")
def get_feed(page: int = 1, category: str = None, severity: str = None,
             db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    q = db.query(ThreatFeed).order_by(desc(ThreatFeed.timestamp))
    if category and category != "all": q = q.filter(ThreatFeed.category == category)
    if severity and severity != "all": q = q.filter(ThreatFeed.severity == severity)
    total = q.count()
    items = q.offset((page - 1) * 20).limit(20).all()
    return {
        "items": [{"id": f.id, "source": f.source, "content": f.content, "category": f.category,
                    "severity": f.severity, "timestamp": f.timestamp.isoformat(), "country": f.country,
                    "iocs": json.loads(f.iocs) if f.iocs else []} for f in items],
        "total": total, "page": page, "pages": (total + 19) // 20
    }

# ── Breach Monitor ────────────────────────────────────────────────────────────
@app.get("/api/breaches")
def get_breaches(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    breaches = db.query(BreachRecord).order_by(desc(BreachRecord.detected_at)).all()
    return [{"id": b.id, "entity": b.entity, "breach_type": b.breach_type, "severity": b.severity,
              "records_exposed": b.records_exposed, "data_types": json.loads(b.data_types),
              "detected_at": b.detected_at.isoformat(), "description": b.description} for b in breaches]

@app.post("/api/breaches/check")
def check_breach(body: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = body.get("query", "").lower()
    results = db.query(BreachRecord).filter(BreachRecord.entity.ilike(f"%{query}%")).all()
    ioc_hits = db.query(IOCRecord).filter(IOCRecord.value.ilike(f"%{query}%")).all()
    return {
        "query": query,
        "breach_hits": [{"entity": b.entity, "severity": b.severity, "records": b.records_exposed,
                          "types": json.loads(b.data_types), "date": b.detected_at.isoformat()} for b in results],
        "ioc_hits": [{"value": i.value, "type": i.ioc_type, "score": i.reputation_score,
                       "tags": json.loads(i.threat_tags)} for i in ioc_hits],
        "risk_score": min(100, len(results) * 25 + len(ioc_hits) * 15)
    }

# ── IOC Hunter ────────────────────────────────────────────────────────────────
@app.get("/api/iocs")
def get_iocs(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    iocs = db.query(IOCRecord).order_by(desc(IOCRecord.reputation_score)).all()
    return [{"id": i.id, "value": i.value, "ioc_type": i.ioc_type, "reputation_score": i.reputation_score,
              "country": i.country, "threat_tags": json.loads(i.threat_tags),
              "first_seen": i.first_seen.isoformat(), "last_seen": i.last_seen.isoformat()} for i in iocs]

@app.post("/api/iocs/search")
def search_ioc(body: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = body.get("query", "")
    existing = db.query(IOCRecord).filter(IOCRecord.value.ilike(f"%{query}%")).first()
    ioc_data = extract_iocs(query)
    if existing:
        return {"found": True, "value": existing.value, "ioc_type": existing.ioc_type,
                "reputation_score": existing.reputation_score, "country": existing.country,
                "whois": json.loads(existing.whois_info), "threat_tags": json.loads(existing.threat_tags),
                "first_seen": existing.first_seen.isoformat(), "last_seen": existing.last_seen.isoformat()}
    return {"found": False, "value": query, "ioc_type": "unknown", "reputation_score": 0,
            "country": "Unknown", "whois": {}, "threat_tags": ["unverified"],
            "extracted": ioc_data, "message": "Not in database"}

# ── Brand Monitor / Watchlist ─────────────────────────────────────────────────
@app.get("/api/watchlist")
def get_watchlist(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    items = db.query(WatchlistItem).filter(WatchlistItem.user_id == user.id).all()
    return [{"id": w.id, "keyword": w.keyword, "item_type": w.item_type,
              "alert_count": w.alert_count, "is_active": w.is_active,
              "created_at": w.created_at.isoformat()} for w in items]

@app.post("/api/watchlist")
def add_watchlist(body: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = WatchlistItem(user_id=user.id, keyword=body["keyword"],
                         item_type=body.get("item_type", "keyword"), alert_count=0)
    db.add(item); db.commit(); db.refresh(item)
    return {"id": item.id, "keyword": item.keyword, "item_type": item.item_type}

@app.delete("/api/watchlist/{item_id}")
def delete_watchlist(item_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = db.query(WatchlistItem).filter(WatchlistItem.id == item_id, WatchlistItem.user_id == user.id).first()
    if not item: raise HTTPException(status_code=404)
    db.delete(item); db.commit()
    return {"deleted": True}

# ── Reports ───────────────────────────────────────────────────────────────────
@app.post("/api/reports/generate")
def generate_report(body: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    entity = body.get("entity", "Unknown")
    breaches = db.query(BreachRecord).filter(BreachRecord.entity.ilike(f"%{entity}%")).all()
    iocs = db.query(IOCRecord).limit(5).all()
    feeds = db.query(ThreatFeed).filter(ThreatFeed.severity.in_(["critical", "high"])).limit(10).all()
    
    ai_data = ai_engine.generate_report(entity, breaches, iocs)
    
    content = {
        "entity": entity, "generated_at": datetime.now(timezone.utc).isoformat(),
        "risk_score": min(100, len(breaches) * 15 + len(iocs) * 5),
        "executive_summary": ai_data.get("executive_summary", ""),
        "breach_summary": [{"entity": b.entity, "severity": b.severity, "records": b.records_exposed} for b in breaches[:5]],
        "ioc_summary": [{"value": i.value, "score": i.reputation_score} for i in iocs],
        "threat_narrative": ai_data.get("threat_narrative", ""),
        "recommendations": ai_data.get("recommendations", [])
    }
    report = Report(user_id=user.id, entity=entity, report_type="threat_dossier", content_json=json.dumps(content))
    db.add(report); db.commit()
    return content

@app.get("/api/reports")
def get_reports(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    reports = db.query(Report).filter(Report.user_id == user.id).order_by(desc(Report.created_at)).all()
    return [{"id": r.id, "entity": r.entity, "report_type": r.report_type,
              "created_at": r.created_at.isoformat()} for r in reports]

# ── WebSocket Live Feed ───────────────────────────────────────────────────────
THREAT_TEMPLATES_WS = [
    {"source": "BreachForums", "content": "FRESH STEALER LOGS - {n}K accounts - includes cookies + passwords", "category": "credentials", "severity": "critical"},
    {"source": "Telegram_CyberGang", "content": "NEW RANSOMWARE VARIANT - AV bypass confirmed - active campaign", "category": "malware", "severity": "critical"},
    {"source": "XSSboard", "content": "0DAY EXPLOIT - Pre-auth RCE - {target} - asking $8500", "category": "exploit", "severity": "high"},
    {"source": "PasteBin_Dark", "content": "CC DUMP - {n}K cards - track 1+2 - {target} bank", "category": "fraud", "severity": "high"},
    {"source": "DarkLeak_Channel", "content": "PHISHING KIT - 2FA bypass - {target} clone - real-time panel", "category": "phishing", "severity": "medium"},
    {"source": "Exploit.in", "content": "COMBOLIST - {n}K valid - {target} users - cracked today", "category": "credentials", "severity": "medium"},
]
TARGETS_WS = ["PayPal", "Google", "Microsoft", "Netflix", "Amazon", "GitHub", "Coinbase"]
GEO_WS = [("Russia", 55.75, 37.62), ("China", 39.91, 116.39), ("Ukraine", 50.45, 30.52),
           ("Netherlands", 52.37, 4.89), ("Nigeria", 6.52, 3.38), ("Romania", 44.43, 26.10)]

@app.websocket("/ws/feed")
async def websocket_feed(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await asyncio.sleep(60) # Just keep connection alive without sending fake threats
    except WebSocketDisconnect:
        pass
# ── Real Intelligence Scanning ───────────────────────────────────────────────
@app.post("/api/scan/file")
async def scan_file(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    file_path = UPLOAD_DIR / file.filename
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    try:
        # 1. Local YARA Scan
        yara_results = scanner.scan_file(str(file_path))
        hashes = scanner.get_file_hashes(str(file_path))
        
        # 2. External API Lookup (VirusTotal)
        vt_results = await intel.check_vt_hash(hashes["sha256"])
        
        return {
            "filename": file.filename,
            "hashes": hashes,
            "yara": yara_results,
            "external": vt_results
        }
    finally:
        if file_path.exists():
            file_path.unlink()

@app.post("/api/scan/ioc")
async def scan_ioc(body: dict, user: User = Depends(get_current_user)):
    ioc = body.get("value")
    ioc_type = body.get("type") # ip, domain, etc.
    
    results = {"ioc": ioc, "type": ioc_type}
    
    if ioc_type == "ip":
        results["abuse_ip"] = await intel.check_abuse_ip(ioc)
    
    # Check VT as well if hash or domain
    if ioc_type in ["hash", "domain", "url"]:
        results["virus_total"] = await intel.check_vt_hash(ioc)
        
    results["ai_analysis"] = ai_engine.analyze_ioc(ioc, ioc_type)
    return results

@app.post("/api/ai/chat")
async def ai_chat(body: dict, user: User = Depends(get_current_user)):
    message = body.get("message", "")
    response = ai_engine.chat(message)
    return {"response": response}
