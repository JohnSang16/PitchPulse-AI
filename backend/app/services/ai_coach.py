from google import genai
import os
from dotenv import load_dotenv

load_dotenv()

MODEL = "gemini-3.5-flash-lite"


def build_prompt(home_team, away_team, home_formation, away_formation, sim):
    return f"""You are an expert football tactical analyst previewing a Premier League match.

{home_team} (home, {home_formation}) vs {away_team} (away, {away_formation}).
Across 10,000 Monte Carlo simulations: {home_team} win {sim['home_win_pct']}%, draw {sim['draw_pct']}%, {away_team} win {sim['away_win_pct']}%.
Expected goals: {home_team} {sim['home_expected_goals']}, {away_team} {sim['away_expected_goals']}.

Write exactly four short paragraphs separated by a blank line, in this order:
1. The overall tactical picture.
2. The key battle to watch.
3. One recommendation for {home_team}.
4. One recommendation for {away_team}.
Each paragraph is at most two sentences. No headings, no numbering, no bullet points. You may bold a key phrase with **double asterisks**."""


def _client():
    return genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))


def get_coaching_insight(home_team, away_team, home_formation, away_formation, simulation_result):
    prompt = build_prompt(home_team, away_team, home_formation, away_formation, simulation_result)
    client = _client()  # keep a reference so it isn't closed mid-request
    return client.models.generate_content(model=MODEL, contents=prompt).text


def stream_coaching_insight(home_team, away_team, home_formation, away_formation, simulation_result):
    prompt = build_prompt(home_team, away_team, home_formation, away_formation, simulation_result)
    client = _client()  # keep a reference: a temporary client is closed before the stream is read
    for chunk in client.models.generate_content_stream(model=MODEL, contents=prompt):
        if chunk.text:
            yield chunk.text
