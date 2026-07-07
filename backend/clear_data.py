from database import SessionLocal, ThreatFeed, BreachRecord, IOCRecord, WatchlistItem, Report

def clear_dummy_data():
    db = SessionLocal()
    try:
        db.query(ThreatFeed).delete()
        db.query(BreachRecord).delete()
        db.query(IOCRecord).delete()
        db.query(WatchlistItem).delete()
        db.query(Report).delete()
        db.commit()
        print("✅ Database successfully cleared of all dummy showcase data.")
        print("✅ User accounts (like analyst@shadowtrace.io) were kept intact!")
    except Exception as e:
        print(f"Error clearing database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    clear_dummy_data()
