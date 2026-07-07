from sqlalchemy import create_engine, Column, Integer, String, Float, Text, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

DATABASE_URL = "sqlite:///./shadowtrace.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="analyst")
    created_at = Column(DateTime, default=datetime.utcnow)
    avatar_url = Column(String, default="")
    bio = Column(String, default="")
    job_title = Column(String, default="Cyber Analyst")
    slack_webhook = Column(String, default="")

class ThreatFeed(Base):
    __tablename__ = "threat_feeds"
    id = Column(Integer, primary_key=True, index=True)
    source = Column(String)
    content = Column(Text)
    category = Column(String)   # credentials | malware | exploit | fraud | phishing
    severity = Column(String)   # critical | high | medium | low
    iocs = Column(Text)         # JSON string of extracted IOCs
    timestamp = Column(DateTime, default=datetime.utcnow)
    country = Column(String, default="Unknown")
    latitude = Column(Float, default=0.0)
    longitude = Column(Float, default=0.0)

class BreachRecord(Base):
    __tablename__ = "breaches"
    id = Column(Integer, primary_key=True, index=True)
    entity = Column(String, index=True)
    breach_type = Column(String)
    severity = Column(String)
    source = Column(String)
    records_exposed = Column(Integer, default=0)
    data_types = Column(Text)   # JSON list
    detected_at = Column(DateTime, default=datetime.utcnow)
    description = Column(Text)

class IOCRecord(Base):
    __tablename__ = "ioc_records"
    id = Column(Integer, primary_key=True, index=True)
    value = Column(String, index=True)
    ioc_type = Column(String)   # ip | domain | email | hash | url
    reputation_score = Column(Float, default=0.0)  # 0 (clean) to 100 (malicious)
    country = Column(String, default="Unknown")
    whois_info = Column(Text)
    threat_tags = Column(Text)  # JSON list
    first_seen = Column(DateTime, default=datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.utcnow)

class WatchlistItem(Base):
    __tablename__ = "watchlist"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)
    keyword = Column(String)
    item_type = Column(String)   # domain | brand | email | keyword
    alert_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    entity = Column(String)
    report_type = Column(String)
    content_json = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def create_tables():
    Base.metadata.create_all(bind=engine)
