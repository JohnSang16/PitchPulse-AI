import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "fallback-secret-key")
    SQLALCHEMY_DATABASE_URI = os.environ.get("PITCHPULSE_DATABASE_URL") or "sqlite:///file:" + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "pitchpulse.db") + "?mode=ro&uri=true"
    SQLALCHEMY_TRACK_MODIFICATIONS = False