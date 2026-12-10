"""Rebuild pitchpulse.db, the read-only SQLite file the API serves from.

Run: cd backend && python build_db.py
"""
import os
import sqlite3

DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pitchpulse.db")

# name, short, attack, defense
TEAMS = [
    ("Arsenal", "ARS", 2.1, 1.8),
    ("Manchester City", "MCI", 2.3, 1.9),
    ("Liverpool", "LIV", 2.2, 1.7),
    ("Manchester United", "MUN", 1.8, 1.6),
    ("Chelsea", "CHE", 1.9, 1.7),
    ("Tottenham", "TOT", 1.8, 1.5),
    ("Newcastle", "NEW", 1.7, 1.6),
    ("Aston Villa", "AVL", 1.8, 1.6),
]

SQUADS = {
    "ARS": [
        ("Kepa", "GK", 1.45, 1.95), ("R. Calafiori", "CB", 1.72, 1.90),
        ("Gabriel Magalhães", "CB", 1.55, 2.05), ("P. Hincapié", "CB", 1.62, 1.88),
        ("M. Lewis-Skelly", "CB", 1.68, 1.82), ("M. Dowman", "CM", 1.60, 1.75),
        ("E. Eze", "CM", 2.05, 1.62), ("I. Ibrahim", "CM", 1.65, 1.78),
        ("Mikel Merino", "CM", 1.88, 1.92), ("B. Bailey-Joseph", "ST", 1.75, 1.55),
        ("Gabriel Jesus", "ST", 2.05, 1.68),
    ],
    "MCI": [
        ("M. Bettinelli", "GK", 1.40, 1.88), ("R. Aït-Nouri", "CB", 1.78, 1.85),
        ("N. Aké", "CB", 1.58, 1.95), ("Max Alleyne", "CB", 1.55, 1.72),
        ("K. Braithwaite", "CB", 1.62, 1.70), ("R. Cherki", "CM", 2.08, 1.62),
        ("P. Foden", "CM", 2.18, 1.72), ("Charlie Gray", "CM", 1.58, 1.60),
        ("M. Kovačić", "CM", 1.92, 1.88), ("J. Doku", "ST", 2.12, 1.58),
        ("E. Haaland", "ST", 2.48, 1.45),
    ],
    "LIV": [
        ("Alisson Becker", "GK", 1.42, 2.10), ("C. Bradley", "RB", 1.82, 1.85),
        ("J. Gomez", "CB", 1.62, 1.92), ("I. Konaté", "CB", 1.58, 2.02),
        ("M. Kerkez", "LB", 1.75, 1.85), ("W. Endo", "CM", 1.78, 1.95),
        ("R. Gravenberch", "CM", 1.88, 1.92), ("C. Jones", "CM", 1.85, 1.78),
        ("J. Frimpong", "RW", 2.05, 1.88), ("F. Chiesa", "LW", 2.08, 1.62),
        ("J. Danns", "ST", 1.72, 1.65),
    ],
    "MUN": [
        ("A. Bayındır", "GK", 1.42, 1.88), ("Diogo Dalot", "RB", 1.88, 1.92),
        ("T. Fredricson", "CB", 1.55, 1.82), ("A. Heaven", "CB", 1.50, 1.75),
        ("P. Dorgu", "LB", 1.85, 1.82), ("Casemiro", "CM", 1.78, 2.08),
        ("Bruno Fernandes", "CM", 2.15, 1.72), ("J. Fletcher", "CM", 1.60, 1.72),
        ("T. Fletcher", "CM", 1.58, 1.70), ("S. Lacey", "ST", 1.65, 1.62),
        ("Bendito Mantato", "ST", 1.70, 1.55),
    ],
    "CHE": [
        ("F. Jörgensen", "GK", 1.42, 1.95), ("Joshua Kofi Acheampong", "RB", 1.75, 1.85),
        ("T. Adarabioyo", "CB", 1.55, 1.92), ("B. Badiashile", "CB", 1.52, 1.95),
        ("T. Chalobah", "CB", 1.62, 1.88), ("Andrey Santos", "CM", 1.78, 1.85),
        ("M. Caicedo", "CM", 1.82, 2.02), ("Dário Essugo", "CM", 1.72, 1.82),
        ("E. Fernández", "CM", 1.95, 1.85), ("L. Delap", "ST", 2.05, 1.58),
        ("Estêvão", "RW", 2.15, 1.62),
    ],
    "TOT": [
        ("A. Gray", "GK", 1.50, 1.85), ("D. Spence", "RB", 1.75, 1.82),
        ("R. Drăgușin", "CB", 1.55, 1.92), ("K. Danso", "CB", 1.55, 1.95),
        ("B. Davies", "LB", 1.62, 1.90), ("R. Bentancur", "CM", 1.85, 1.92),
        ("L. Bergvall", "CM", 1.82, 1.85), ("X. Simons", "CM", 2.05, 1.78),
        ("R. Kolo Muani", "ST", 2.08, 1.62), ("B. Austin", "ST", 1.88, 1.65),
        ("Aidan Harris", "ST", 1.65, 1.58),
    ],
    "NEW": [
        ("M. Bizot", "GK", 1.42, 1.92), ("E. Krafth", "RB", 1.68, 1.82),
        ("S. Botman", "CB", 1.55, 2.02), ("D. Burn", "CB", 1.58, 1.92),
        ("L. Hall", "LB", 1.72, 1.82), ("Bruno Guimarães", "CM", 2.02, 2.08),
        ("Joelinton", "CM", 1.92, 1.88), ("L. Miley", "CM", 1.75, 1.78),
        ("J. Murphy", "RW", 1.95, 1.72), ("S. Neave", "ST", 1.70, 1.65),
        ("S. Alabi", "GK", 1.45, 1.85),
    ],
    "AVL": [
        ("E. Konsa", "CB", 1.58, 2.02), ("M. Cash", "RB", 1.78, 1.88),
        ("L. Bogarde", "CB", 1.58, 1.88), ("Andrés García", "CB", 1.62, 1.82),
        ("L. Digne", "LB", 1.75, 1.85), ("R. Barkley", "CM", 1.92, 1.82),
        ("B. Burrows", "LB", 1.68, 1.78), ("Alysson Edward", "CM", 1.65, 1.70),
        ("E. Buendía", "RW", 2.02, 1.72), ("T. Abraham", "ST", 2.05, 1.62),
        ("J. Byfield", "ST", 1.72, 1.58),
    ],
}

if __name__ == "__main__":
    if os.path.exists(DB):
        os.remove(DB)
    con = sqlite3.connect(DB)
    con.executescript("""
    CREATE TABLE teams (id INTEGER PRIMARY KEY, name TEXT NOT NULL, short_name TEXT NOT NULL,
        attack_rating REAL, defense_rating REAL, logo_url TEXT);
    CREATE TABLE players (id INTEGER PRIMARY KEY, name TEXT NOT NULL, position TEXT NOT NULL,
        team_id INTEGER NOT NULL REFERENCES teams(id), attack_rating REAL, defense_rating REAL,
        x_position REAL DEFAULT 0.0, y_position REAL DEFAULT 0.0);
    """)
    for name, short, atk, dfn in TEAMS:
        tid = con.execute("INSERT INTO teams (name, short_name, attack_rating, defense_rating) VALUES (?,?,?,?)",
                          (name, short, atk, dfn)).lastrowid
        con.executemany("INSERT INTO players (name, position, team_id, attack_rating, defense_rating) VALUES (?,?,?,?,?)",
                        [(n, pos, tid, a, d) for n, pos, a, d in SQUADS[short]])
    con.commit()
    assert con.execute("SELECT COUNT(*) FROM players").fetchone()[0] == 88
    print("built", DB)
