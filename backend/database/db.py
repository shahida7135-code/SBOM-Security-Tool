import sqlite3
import json
from contextlib import contextmanager
from typing import Generator, Any, List, Dict, Optional
from config import Config

def dict_factory(cursor: sqlite3.Cursor, row: tuple) -> Dict[str, Any]:
    """Convert SQLite row tuple to dictionary."""
    fields = [column[0] for column in cursor.description]
    return {key: value for key, value in zip(fields, row)}

@contextmanager
def get_db_connection() -> Generator[sqlite3.Connection, None, None]:
    """Context manager for thread-safe SQLite database connection."""
    conn = sqlite3.connect(Config.DATABASE_PATH, timeout=20.0)
    conn.row_factory = dict_factory
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db() -> None:
    """Initialize SQLite database tables and indexes."""
    with get_db_connection() as conn:
        cursor = conn.cursor()

        # Scans table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS scans (
                id TEXT PRIMARY KEY,
                project_name TEXT NOT NULL,
                file_name TEXT,
                file_size INTEGER DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'PENDING',
                status_message TEXT DEFAULT '',
                total_dependencies INTEGER DEFAULT 0,
                total_vulnerabilities INTEGER DEFAULT 0,
                critical_count INTEGER DEFAULT 0,
                high_count INTEGER DEFAULT 0,
                medium_count INTEGER DEFAULT 0,
                low_count INTEGER DEFAULT 0,
                unrated_count INTEGER DEFAULT 0,
                ecosystem_breakdown TEXT DEFAULT '{}',
                sbom_path TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                completed_at TIMESTAMP,
                error_message TEXT
            );
        """)

        # Dependencies table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS dependencies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_id TEXT NOT NULL,
                name TEXT NOT NULL,
                version TEXT NOT NULL,
                version_raw TEXT,
                ecosystem TEXT NOT NULL,
                is_direct INTEGER DEFAULT 1,
                purl TEXT,
                license TEXT,
                manifest_file TEXT,
                vuln_count INTEGER DEFAULT 0,
                max_severity TEXT,
                FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
            );
        """)

        # Vulnerabilities table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS vulnerabilities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_id TEXT NOT NULL,
                dependency_id INTEGER,
                dependency_name TEXT NOT NULL,
                dependency_version TEXT NOT NULL,
                ecosystem TEXT NOT NULL,
                vuln_id TEXT NOT NULL,
                cve_id TEXT,
                aliases TEXT DEFAULT '[]',
                summary TEXT,
                details TEXT,
                severity TEXT NOT NULL DEFAULT 'UNRATED',
                cvss_score REAL,
                cvss_vector TEXT,
                affected_range TEXT,
                fixed_version TEXT,
                references_json TEXT DEFAULT '[]',
                database_source TEXT DEFAULT 'OSV.dev',
                published_at TEXT,
                FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE,
                FOREIGN KEY (dependency_id) REFERENCES dependencies(id) ON DELETE SET NULL
            );
        """)

        # Reports table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                scan_id TEXT NOT NULL,
                format TEXT NOT NULL,
                file_path TEXT NOT NULL,
                generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
            );
        """)

        # Indexes for fast querying
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_dependencies_scan_id ON dependencies(scan_id);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_vulnerabilities_scan_id ON vulnerabilities(scan_id);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_vulnerabilities_severity ON vulnerabilities(severity);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at DESC);")
