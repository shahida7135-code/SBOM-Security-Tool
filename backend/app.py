import os
import logging
from flask import Flask, jsonify, send_file, send_from_directory, request
from flask_cors import CORS

from config import Config
from database.db import init_db
from routes.scan_routes import scan_bp
from routes.dependency_routes import dependency_bp
from routes.vulnerability_routes import vulnerability_bp
from routes.sbom_routes import sbom_bp
from routes.report_routes import report_bp
from routes.stats_routes import stats_bp

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("sbom_tool")

FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))

def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize database
    try:
        init_db()
        logger.info("Database initialized successfully.")
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")

    # Register API blueprints
    app.register_blueprint(scan_bp)
    app.register_blueprint(dependency_bp)
    app.register_blueprint(vulnerability_bp)
    app.register_blueprint(sbom_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(stats_bp)

    # Single Page Application (SPA) frontend server
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        # Don't intercept API 404s
        if path.startswith("api"):
            return jsonify({"error": "Resource Not Found"}), 404

        target = os.path.join(FRONTEND_DIST, path)
        if path and os.path.isfile(target):
            return send_from_directory(FRONTEND_DIST, path)

        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(index_file):
            return send_file(index_file)

        return jsonify({
            "status": "SBOM Security Tool Backend is Running",
            "message": "Backend REST API is operational.",
            "frontend_dev_url": "http://localhost:5173",
            "available_endpoints": [
                "/api/health",
                "/api/stats/dashboard",
                "/api/scans"
            ]
        })

    # Global Error Handlers for API
    @app.errorhandler(400)
    def handle_bad_request(e):
        return jsonify({"error": "Bad Request", "message": str(e)}), 400

    @app.errorhandler(404)
    def handle_not_found(e):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource Not Found"}), 404
        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(index_file):
            return send_file(index_file)
        return jsonify({"error": "Resource Not Found"}), 404

    @app.errorhandler(413)
    def handle_payload_too_large(e):
        return jsonify({"error": "Uploaded file exceeds maximum limit of 50MB."}), 413

    @app.errorhandler(500)
    def handle_internal_server_error(e):
        logger.error(f"Internal server error: {e}")
        return jsonify({"error": "Internal Server Error", "message": "An unexpected error occurred."}), 500

    return app

app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    logger.info(f"Starting SBOM Security Assessment Tool on http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
