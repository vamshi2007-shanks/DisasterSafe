
from flask import Flask, request, jsonify
from functools import wraps
import os
import json
import urllib.request
import urllib.parse

from database import init_db, get_db_connection

app = Flask(__name__)

ADMIN_KEY = os.environ.get(
    "DISASTERSAFE_ADMIN_KEY",
    "492007"
)

ALLOWED_ORIGINS = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
]

VALID_SEVERITIES = ["Moderate", "High", "Critical"]
VALID_REPORT_STATUSES = ["Pending", "Approved", "Rejected"]
VALID_VERIFICATION = ["Verified", "Unverified"]


# ---------------- CORS ----------------

@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin")

    if origin in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin

    response.headers["Access-Control-Allow-Headers"] = (
        "Content-Type, X-Admin-Key"
    )
    response.headers["Access-Control-Allow-Methods"] = (
        "GET, POST, PATCH, DELETE, OPTIONS"
    )
    response.headers["Access-Control-Allow-Credentials"] = "true"

    return response


# ---------------- ADMIN SECURITY ----------------

def admin_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):

        if request.method == "OPTIONS":
            return "", 204

        key = request.headers.get("X-Admin-Key")

        if key != ADMIN_KEY:
            return jsonify({
                "success": False,
                "message": "Unauthorized. Invalid admin key."
            }), 401

        return func(*args, **kwargs)

    return wrapper


# ---------------- HOME ----------------

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "project": "DisasterSafe",
        "description": (
            "Community Disaster Preparedness "
            "and Emergency Information System"
        ),
        "status": "Backend running successfully"
    })


# ---------------- DASHBOARD ----------------

@app.route("/api/dashboard", methods=["GET"])
def dashboard():

    with get_db_connection() as conn:

        total_alerts = conn.execute(
            "SELECT COUNT(*) FROM alerts"
        ).fetchone()[0]

        total_shelters = conn.execute(
            "SELECT COUNT(*) FROM shelters WHERE verified = 1"
        ).fetchone()[0]

        pending_reports = conn.execute(
            "SELECT COUNT(*) FROM reports WHERE status = 'Pending'"
        ).fetchone()[0]

        total_guides = conn.execute(
            "SELECT COUNT(*) FROM guides"
        ).fetchone()[0]

    return jsonify({
        "total_alerts": total_alerts,
        "verified_shelters": total_shelters,
        "pending_reports": pending_reports,
        "preparedness_guides": total_guides
    })


# ---------------- PUBLIC EMERGENCY ALERTS ----------------

@app.route("/api/alerts", methods=["GET"])
def get_alerts():

    with get_db_connection() as conn:
        rows = conn.execute("""
            SELECT *
            FROM alerts
            ORDER BY created_at DESC, id DESC
        """).fetchall()

    return jsonify([dict(row) for row in rows])


# Anyone can submit an alert.
# It becomes public immediately and is labelled Unverified.

@app.route("/api/alerts", methods=["POST"])
def submit_public_alert():

    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "Other")).strip()
    affected_area = str(
        data.get("affected_area", data.get("location", ""))
    ).strip()
    severity = str(data.get("severity", "Moderate")).strip()
    message = str(
        data.get("message", data.get("description", ""))
    ).strip()
    action = str(data.get("action", "")).strip()

    if not title or not category or not affected_area or not message:
        return jsonify({
            "success": False,
            "message": "Please provide title, category, location and description."
        }), 400

    if severity not in VALID_SEVERITIES:
        return jsonify({
            "success": False,
            "message": "Invalid severity. Choose Moderate, High or Critical."
        }), 400

    if len(title) > 120 or len(category) > 50:
        return jsonify({
            "success": False,
            "message": "Title or category is too long."
        }), 400

    if len(affected_area) > 200 or len(message) > 3000:
        return jsonify({
            "success": False,
            "message": "Location or description is too long."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            INSERT INTO alerts (
                title,
                category,
                message,
                severity,
                affected_area,
                action,
                source,
                verification_status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            title,
            category,
            message,
            severity,
            affected_area,
            action,
            "Community Submitted",
            "Unverified"
        ))

        alert_id = cursor.lastrowid

        alert = conn.execute(
            "SELECT * FROM alerts WHERE id = ?",
            (alert_id,)
        ).fetchone()

    return jsonify({
        "success": True,
        "message": "Emergency alert published successfully.",
        "alert": dict(alert)
    }), 201


# ---------------- ADMIN: CREATE ALERT ----------------

@app.route("/api/admin/alerts", methods=["POST"])
@admin_required
def create_admin_alert():

    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "Other")).strip()
    message = str(data.get("message", "")).strip()
    severity = str(data.get("severity", "Moderate")).strip()
    affected_area = str(data.get("affected_area", "")).strip()
    action = str(data.get("action", "")).strip()

    if not title or not message or not affected_area:
        return jsonify({
            "success": False,
            "message": "Title, message and affected area are required."
        }), 400

    if severity not in VALID_SEVERITIES:
        return jsonify({
            "success": False,
            "message": "Invalid severity."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            INSERT INTO alerts (
                title,
                category,
                message,
                severity,
                affected_area,
                action,
                source,
                verification_status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            title,
            category,
            message,
            severity,
            affected_area,
            action,
            "Admin Published",
            "Verified"
        ))

        alert_id = cursor.lastrowid

        alert = conn.execute(
            "SELECT * FROM alerts WHERE id = ?",
            (alert_id,)
        ).fetchone()

    return jsonify({
        "success": True,
        "message": "Admin alert published successfully.",
        "alert": dict(alert)
    }), 201


# ---------------- ADMIN: VERIFY ALERT ----------------

@app.route("/api/admin/alerts/<int:alert_id>", methods=["PATCH"])
@admin_required
def update_alert_verification(alert_id):

    data = request.get_json(silent=True) or {}
    verification = str(
        data.get("verification_status", "")
    ).strip()

    if verification not in VALID_VERIFICATION:
        return jsonify({
            "success": False,
            "message": "Choose Verified or Unverified."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            UPDATE alerts
            SET verification_status = ?
            WHERE id = ?
        """, (verification, alert_id))

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Alert not found."
            }), 404

    return jsonify({
        "success": True,
        "message": f"Alert marked as {verification}."
    })


# ---------------- ADMIN: DELETE ALERT ----------------

@app.route("/api/admin/alerts/<int:alert_id>", methods=["DELETE"])
@admin_required
def delete_alert(alert_id):

    with get_db_connection() as conn:

        cursor = conn.execute(
            "DELETE FROM alerts WHERE id = ?",
            (alert_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Alert not found."
            }), 404

    return jsonify({
        "success": True,
        "message": "Alert deleted successfully."
    })


# ---------------- PREPAREDNESS GUIDES ----------------

@app.route("/api/guides", methods=["GET"])
def get_guides():

    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM guides ORDER BY id DESC"
        ).fetchall()

    return jsonify([dict(row) for row in rows])


@app.route("/api/admin/guides", methods=["POST"])
@admin_required
def create_guide():

    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "")).strip()
    content = str(data.get("content", "")).strip()

    if not title or not category or not content:
        return jsonify({
            "success": False,
            "message": "All guide fields are required."
        }), 400

    with get_db_connection() as conn:
        cursor = conn.execute("""
            INSERT INTO guides (title, category, content)
            VALUES (?, ?, ?)
        """, (title, category, content))

    return jsonify({
        "success": True,
        "message": "Guide created successfully.",
        "id": cursor.lastrowid
    }), 201


# ---------------- EMERGENCY CONTACTS ----------------

@app.route("/api/contacts", methods=["GET"])
def get_contacts():

    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM contacts ORDER BY id"
        ).fetchall()

    return jsonify([dict(row) for row in rows])


# ---------------- SAFE SHELTERS ----------------

@app.route("/api/shelters", methods=["GET"])
def get_shelters():

    with get_db_connection() as conn:
        rows = conn.execute("""
            SELECT *
            FROM shelters
            WHERE verified = 1
            ORDER BY id DESC
        """).fetchall()

    return jsonify([dict(row) for row in rows])


@app.route("/api/admin/shelters", methods=["POST"])
@admin_required
def create_shelter():

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    address = str(data.get("address", "")).strip()

    if not name or not address:
        return jsonify({
            "success": False,
            "message": "Shelter name and address are required."
        }), 400

    try:
        latitude = data.get("latitude")
        longitude = data.get("longitude")
        capacity = data.get("capacity")

        latitude = float(latitude) if latitude not in (None, "") else None
        longitude = float(longitude) if longitude not in (None, "") else None
        capacity = int(capacity) if capacity not in (None, "") else None

        if capacity is not None and capacity < 0:
            raise ValueError()

    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "message": "Invalid shelter coordinates or capacity."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            INSERT INTO shelters (
                name, address, latitude, longitude,
                capacity, verified
            )
            VALUES (?, ?, ?, ?, ?, 1)
        """, (
            name, address, latitude, longitude, capacity
        ))

    return jsonify({
        "success": True,
        "message": "Shelter added successfully.",
        "id": cursor.lastrowid
    }), 201


# ---------------- COMMUNITY HAZARD REPORTS ----------------

@app.route("/api/reports", methods=["POST"])
def submit_report():

    data = request.get_json(silent=True) or {}

    reporter_name = str(
        data.get("reporter_name", "")
    ).strip()

    category = str(data.get("category", "")).strip()
    location = str(data.get("location", "")).strip()
    description = str(data.get("description", "")).strip()

    if not category or not location or not description:
        return jsonify({
            "success": False,
            "message": "Category, location and description are required."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            INSERT INTO reports (
                reporter_name,
                category,
                location,
                description,
                status
            )
            VALUES (?, ?, ?, ?, 'Pending')
        """, (
            reporter_name,
            category,
            location,
            description
        ))

    return jsonify({
        "success": True,
        "message": "Hazard report submitted successfully.",
        "report_id": cursor.lastrowid
    }), 201


# ---------------- ADMIN: VIEW REPORTS ----------------

@app.route("/api/admin/reports", methods=["GET"])
@admin_required
def get_admin_reports():

    with get_db_connection() as conn:
        rows = conn.execute("""
            SELECT *
            FROM reports
            ORDER BY created_at DESC, id DESC
        """).fetchall()

    return jsonify([dict(row) for row in rows])


# ---------------- ADMIN: UPDATE REPORT STATUS ----------------

@app.route("/api/admin/reports/<int:report_id>", methods=["PATCH"])
@admin_required
def update_report(report_id):

    data = request.get_json(silent=True) or {}
    status = str(data.get("status", "")).strip()

    if status not in VALID_REPORT_STATUSES:
        return jsonify({
            "success": False,
            "message": "Status must be Pending, Approved or Rejected."
        }), 400

    with get_db_connection() as conn:

        cursor = conn.execute("""
            UPDATE reports
            SET status = ?
            WHERE id = ?
        """, (status, report_id))

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Report not found."
            }), 404

    return jsonify({
        "success": True,
        "message": f"Report marked as {status}."
    })



# ---------------- SURVIVAL RISK ANALYZER ----------------

def fetch_weather_data(latitude, longitude):
    """Fetch current weather and forecast from Open-Meteo."""

    params = urllib.parse.urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "precipitation,"
            "rain,"
            "showers,"
            "wind_speed_10m,"
            "wind_gusts_10m,"
            "weather_code"
        ),
        "hourly": "precipitation_probability",
        "forecast_days": 1,
        "timezone": "auto"
    })

    url = "https://api.open-meteo.com/v1/forecast?" + params

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "DisasterSafe/1.0"}
    )

    with urllib.request.urlopen(req, timeout=12) as response:
        return json.loads(response.read().decode("utf-8"))


def geocode_location(location):
    """Convert a manually entered place into coordinates."""

    params = urllib.parse.urlencode({
        "name": location,
        "count": 1,
        "language": "en",
        "format": "json"
    })

    url = "https://geocoding-api.open-meteo.com/v1/search?" + params

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "DisasterSafe/1.0"}
    )

    with urllib.request.urlopen(req, timeout=12) as response:
        result = json.loads(response.read().decode("utf-8"))

    places = result.get("results", [])

    if not places:
        return None

    place = places[0]

    return {
        "latitude": place["latitude"],
        "longitude": place["longitude"],
        "name": place.get("name", location),
        "country": place.get("country", "")
    }


@app.route("/api/analyzer/weather", methods=["GET"])
def analyzer_weather():

    location = request.args.get("location", "").strip()
    latitude = request.args.get("latitude", "").strip()
    longitude = request.args.get("longitude", "").strip()

    try:

        # GPS coordinates
        if latitude and longitude:

            latitude = float(latitude)
            longitude = float(longitude)

            if not (-90 <= latitude <= 90):
                raise ValueError()

            if not (-180 <= longitude <= 180):
                raise ValueError()

            place_name = "GPS selected location"

        # Manually entered location
        elif location:

            if len(location) > 150:
                return jsonify({
                    "success": False,
                    "message": "Location name is too long."
                }), 400

            place = geocode_location(location)

            if not place:
                return jsonify({
                    "success": False,
                    "message": "Location not found. Try another place."
                }), 404

            latitude = place["latitude"]
            longitude = place["longitude"]

            place_name = place["name"]

            if place["country"]:
                place_name += ", " + place["country"]

        else:
            return jsonify({
                "success": False,
                "message": "Provide GPS coordinates or a location name."
            }), 400

        weather = fetch_weather_data(latitude, longitude)

        current = weather.get("current", {})

        return jsonify({
            "success": True,
            "location": place_name,
            "coordinates": {
                "latitude": latitude,
                "longitude": longitude
            },
            "weather": {
                "temperature_c": current.get("temperature_2m"),
                "humidity_percent": current.get("relative_humidity_2m"),
                "precipitation_mm": current.get("precipitation"),
                "rain_mm": current.get("rain"),
                "wind_speed_kmh": current.get("wind_speed_10m"),
                "wind_gusts_kmh": current.get("wind_gusts_10m"),
                "weather_code": current.get("weather_code"),
                "time": current.get("time")
            },
            "data_source": "Open-Meteo",
            "data_status": "Weather data retrieved",
            "disclaimer": (
                "Weather information is not an official disaster warning "
                "or a survival probability. Follow local emergency authorities."
            )
        })

    except ValueError:
        return jsonify({
            "success": False,
            "message": "Invalid GPS coordinates."
        }), 400

    except Exception:
        app.logger.exception("Weather analyzer request failed")

        return jsonify({
            "success": False,
            "message": (
                "Unable to retrieve weather data right now. "
                "Please try again later."
            )
        }), 503

# ---------------- START SERVER ----------------

if __name__ == "__main__":

    init_db()

    print("====================================")
    print("       DISASTERSAFE BACKEND")
    print("====================================")
    print("Database initialized successfully")
    print("Server: http://127.0.0.1:5000")
    print("====================================")

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )
