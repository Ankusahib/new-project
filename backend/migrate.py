import sqlite3

def migrate():
    try:
        conn = sqlite3.connect('D:/new project/backend/shadowtrace.db')
        c = conn.cursor()
        c.execute("ALTER TABLE users ADD COLUMN avatar_url VARCHAR DEFAULT ''")
        c.execute("ALTER TABLE users ADD COLUMN bio VARCHAR DEFAULT ''")
        c.execute("ALTER TABLE users ADD COLUMN job_title VARCHAR DEFAULT 'Cyber Analyst'")
        c.execute("ALTER TABLE users ADD COLUMN slack_webhook VARCHAR DEFAULT ''")
        conn.commit()
        conn.close()
        print("Migration successful.")
    except Exception as e:
        print("Migration skipped or already applied:", e)

if __name__ == '__main__':
    migrate()
