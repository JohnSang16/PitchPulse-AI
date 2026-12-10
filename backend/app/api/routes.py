from flask import Blueprint, Response, current_app, jsonify, request, stream_with_context
from app.models.team import Team
from app.services.monte_carlo import run_simulation
from app.services.ai_coach import get_coaching_insight, stream_coaching_insight
from app.extensions import db
import os

api_bp = Blueprint("api", __name__)

@api_bp.route("/hello")
def hello():
    return jsonify({"message": "PitchPulse AI is alive ⚽", "status": "ok"})

@api_bp.route("/teams")
def get_teams():
    teams = Team.query.all()
    return jsonify([team.to_dict() for team in teams])

@api_bp.route("/simulate", methods=["POST"])
def simulate():
    data = request.get_json()
    
    home_team = Team.query.get(data.get("home_team_id"))
    away_team = Team.query.get(data.get("away_team_id"))

    if not home_team or not away_team:
        return jsonify({"error": "Invalid team IDs"}), 400

    result = run_simulation(
        home_attack=home_team.attack_rating,
        home_defense=home_team.defense_rating,
        away_attack=away_team.attack_rating,
        away_defense=away_team.defense_rating
    )

    return jsonify({
        "home_team": home_team.name,
        "away_team": away_team.name,
        **result
    })

@api_bp.route("/coach", methods=["POST"])
def coach():
    data = request.get_json()

    home_team = Team.query.get(data.get("home_team_id"))
    away_team = Team.query.get(data.get("away_team_id"))

    if not home_team or not away_team:
        return jsonify({"error": "Invalid team IDs"}), 400

    simulation_result = run_simulation(
        home_attack=home_team.attack_rating,
        home_defense=home_team.defense_rating,
        away_attack=away_team.attack_rating,
        away_defense=away_team.defense_rating
    )

    try:
        insight = get_coaching_insight(
            home_team=home_team.name,
            away_team=away_team.name,
            home_formation=data.get("home_formation", "4-4-2"),
            away_formation=data.get("away_formation", "4-3-3"),
            simulation_result=simulation_result
        )
    except Exception as e:
        current_app.logger.error("coach failed: %s: %s", type(e).__name__, str(e)[:400])
        return jsonify({"error": "AI coach is unavailable right now"}), 503

    return jsonify({
        "home_team": home_team.name,
        "away_team": away_team.name,
        "insight": insight,
        **simulation_result
    })

@api_bp.route("/teams/<int:team_id>/players")
def get_team_players(team_id):
    team = Team.query.get(team_id)
    if not team:
        return jsonify({"error": "Team not found"}), 404
    return jsonify({
        "team": team.to_dict(),
        "players": [p.to_dict() for p in team.players]
    })


FORMATION_OK = {"4-4-2", "4-3-3", "3-5-2"}
SIM_KEYS = ("home_win_pct", "draw_pct", "away_win_pct", "home_expected_goals", "away_expected_goals")


@api_bp.route("/coach/stream", methods=["POST"])
def coach_stream():
    data = request.get_json(silent=True) or {}
    home_team = db.session.get(Team, data.get("home_team_id"))
    away_team = db.session.get(Team, data.get("away_team_id"))
    if not home_team or not away_team:
        return jsonify({"error": "Invalid team IDs"}), 400

    home_formation = data.get("home_formation") if data.get("home_formation") in FORMATION_OK else "4-4-2"
    away_formation = data.get("away_formation") if data.get("away_formation") in FORMATION_OK else "4-3-3"

    # Reuse the numbers the user is already looking at, so the read matches the odds on screen.
    sim = data.get("simulation") or {}
    try:
        sim = {k: round(float(sim[k]), 2) for k in SIM_KEYS}
        if not all(0 <= v <= 100 for v in sim.values()):
            raise ValueError
    except (KeyError, TypeError, ValueError):
        sim = run_simulation(home_team.attack_rating, home_team.defense_rating,
                             away_team.attack_rating, away_team.defense_rating)

    def generate():
        try:
            yield from stream_coaching_insight(home_team.name, away_team.name, home_formation, away_formation, sim)
        except Exception as e:
            current_app.logger.error("coach stream failed: %s: %s", type(e).__name__, str(e)[:400])
            yield "\n\n[[coach-error]]"

    return Response(stream_with_context(generate()), mimetype="text/plain",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
