import os
import sqlite3
import pymysql
from datetime import datetime

DB_HOST = os.environ.get('DB_HOST', 'localhost')
DB_USER = os.environ.get('DB_USER', 'root')
DB_PASSWORD = os.environ.get('DB_PASSWORD', '')  # MySQL default is empty
DB_NAME = os.environ.get('DB_NAME', 'smart_waste_db')
USE_SQLITE = os.environ.get('USE_SQLITE', 'false').lower() == 'true'

SQLITE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'waste_classifier.db')

_is_sqlite = False

def get_db_connection():
    global _is_sqlite
    
    if USE_SQLITE:
        _is_sqlite = True
        return sqlite3.connect(SQLITE_PATH), True

    try:
        # First try to connect without database to create it if it doesn't exist
        conn = pymysql.connect(
            host=DB_HOST,
            user=DB_USER,
            password=DB_PASSWORD,
            autocommit=True
        )
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME}")
        conn.close()

        # Connect to the database
        conn = pymysql.connect(
            host=DB_HOST,
            user=DB_USER,
            password=DB_PASSWORD,
            database=DB_NAME,
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=True
        )
        _is_sqlite = False
        return conn, False
    except Exception as e:
        print(f"MySQL Connection Failed: {e}. Falling back to SQLite...")
        _is_sqlite = True
        # SQLite connection
        conn = sqlite3.connect(SQLITE_PATH)
        # Return dict-like cursor for SQLite to match pymysql DictCursor
        conn.row_factory = sqlite3.Row
        return conn, True

def init_db():
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()

    if is_sqlite:
        print("Initializing SQLite Database...")
        # Users Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                otp TEXT,
                otp_expiry TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Waste Category Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS waste_categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                recyclable INTEGER DEFAULT 1,
                recycling_instructions TEXT,
                disposal_method TEXT,
                safety_instructions TEXT,
                carbon_saved REAL DEFAULT 0.0
            )
        ''')

        # Prediction History Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS prediction_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                category TEXT NOT NULL,
                confidence REAL NOT NULL,
                image_path TEXT NOT NULL,
                processing_time REAL NOT NULL,
                carbon_saved REAL DEFAULT 0.0,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
            )
        ''')

        # Feedback Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                username TEXT,
                email TEXT,
                message TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
            )
        ''')

        # Admin Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS admin (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        ''')
    else:
        print("Initializing MySQL Database...")
        # Users Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                otp VARCHAR(10),
                otp_expiry DATETIME,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Waste Category Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS waste_categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                recyclable TINYINT DEFAULT 1,
                recycling_instructions TEXT,
                disposal_method TEXT,
                safety_instructions TEXT,
                carbon_saved DOUBLE DEFAULT 0.0
            )
        ''')

        # Prediction History Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS prediction_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT,
                category VARCHAR(100) NOT NULL,
                confidence DOUBLE NOT NULL,
                image_path VARCHAR(255) NOT NULL,
                processing_time DOUBLE NOT NULL,
                carbon_saved DOUBLE DEFAULT 0.0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
            )
        ''')

        # Feedback Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS feedback (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT,
                username VARCHAR(100),
                email VARCHAR(100),
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
            )
        ''')

        # Admin Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS admin (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')

    # Seed initial waste categories if empty
    check_empty_query = "SELECT COUNT(*) FROM waste_categories"
    cursor.execute(check_empty_query)
    count = cursor.fetchone()
    if is_sqlite:
        count = count[0]
    else:
        count = count['COUNT(*)'] if isinstance(count, dict) else count[0]

    if count == 0:
        print("Seeding default waste categories...")
        default_categories = [
            ('Plastic', 1, 
             'Rinse out any food or liquid residue. Compress the bottle or container to save space. Place in blue recycling bin.', 
             'Recycle via curb-side collection or local recycling center.', 
             'Avoid recycling contaminated plastic or containers that held toxic substances.', 
             0.05),
            ('Paper', 1, 
             'Ensure paper is clean and dry. Flatten cardboard boxes. Remove any plastic sleeves or window films.', 
             'Place in paper recycling bin or compost clean cardboard.', 
             'Do not recycle wet, greasy, or food-soiled paper (e.g., pizza boxes).', 
             0.03),
            ('Metal', 1, 
             'Rinse clean. Empty cans completely. Keep metal lids inside the cans or recycle them separately.', 
             'Recycle in metal recycling bin. Metal can be recycled indefinitely.', 
             'Watch out for sharp edges on opened cans.', 
             0.08),
            ('Glass', 1, 
             'Rinse glass jars and bottles. Separate metal caps and lids. Sort by color if required locally.', 
             'Place in designated glass recycling bin. Do not break intentionally.', 
             'Handle carefully to avoid breakage and injury. Do not recycle heat-resistant glass (e.g., Pyrex).', 
             0.04),
            ('Biodegradable', 0, 
             'Collect in a compostable bag or bin. Can include vegetable scraps, fruits, coffee grounds, and yard waste.', 
             'Dispose in organic waste bin or transfer to home composting pile.', 
             'Keep dairy, meat, and oils out of basic home compost bins to avoid pests.', 
             0.02)
        ]
        
        insert_query = "INSERT INTO waste_categories (name, recyclable, recycling_instructions, disposal_method, safety_instructions, carbon_saved) VALUES (%s, %s, %s, %s, %s, %s)"
        if is_sqlite:
            insert_query = insert_query.replace('%s', '?')
            
        cursor.executemany(insert_query, default_categories)
        conn.commit()

    # Seed default admin user (username: admin, password: adminpassword)
    # Using a pre-hashed bcrypt hash for 'adminpassword' to avoid import issues inside database.py
    # '$2b$12$R.S4oO8w.b0nL1j3V4190ePZ8J6X.7b17h8DqYg4YV2vA722G.Bne'
    cursor.execute("SELECT COUNT(*) FROM admin")
    admin_count = cursor.fetchone()
    if is_sqlite:
        admin_count = admin_count[0]
    else:
        admin_count = admin_count['COUNT(*)'] if isinstance(admin_count, dict) else admin_count[0]

    if admin_count == 0:
        print("Seeding default admin user...")
        admin_insert = "INSERT INTO admin (username, password_hash) VALUES (%s, %s)"
        if is_sqlite:
            admin_insert = admin_insert.replace('%s', '?')
        cursor.execute(admin_insert, ('admin', '$2b$12$cJWx8uHvxUcwLSdWJ.izJOUFYDRI0rwPIYSDQ2lxJZ8rTMf7d5NN2'))
        conn.commit()

    conn.close()
    print("Database Initialized successfully!")

if __name__ == '__main__':
    init_db()
