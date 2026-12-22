
import sqlite3
from flask import Flask, request, jsonify
from flask_cors import CORS
from database import get_db_connection, init_db

app = Flask(__name__)
CORS(app)

init_db()


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy"}), 200


@app.route("/api/clearance", methods=["GET"])
def get_clearance():
    conn = get_db_connection()

    try:
        data = conn.execute(
            "SELECT * FROM clearance ORDER BY id DESC"
        ).fetchall()

        return jsonify([dict(row) for row in data]), 200
    finally:
        conn.close()


@app.route("/api/clearance", methods=["POST"])
def create_clearance():
    data = request.get_json(silent=True) or {}

    required = [
        "nama",
        "nim",
        "study_program",
        "laboratory",
        "keperluan"
    ]

    if not all(
        isinstance(data.get(field), str) and data[field].strip()
        for field in required
    ):
        return jsonify({
            "error": "Semua field wajib diisi"
        }), 400

    nama = data["nama"].strip()
    nim = data["nim"].strip()
    study_program = data["study_program"].strip()
    laboratory = data["laboratory"].strip()
    keperluan = data["keperluan"].strip()

    conn = get_db_connection()

    try:
        cursor = conn.execute(
            """
            INSERT INTO clearance
            (nama, nim, study_program, laboratory, keperluan)
            VALUES (?, ?, ?, ?, ?)
            """,
            (nama, nim, study_program, laboratory, keperluan)
        )

        conn.commit()

        return jsonify({
            "message": "Pengajuan berhasil",
            "id": cursor.lastrowid
        }), 201

    except sqlite3.IntegrityError:
        return jsonify({
            "error": "NIM sudah terdaftar"
        }), 409

    finally:
        conn.close()


@app.route("/api/clearance/<int:id>", methods=["PUT"])
def update_clearance(id):
    data = request.get_json(silent=True) or {}
    status = data.get("status")

    if status not in ["Approved", "Rejected"]:
        return jsonify({
            "error": "Status tidak valid"
        }), 400

    conn = get_db_connection()

    try:
        cursor = conn.execute(
            "UPDATE clearance SET status = ? WHERE id = ?",
            (status, id)
        )

        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "error": "Data tidak ditemukan"
            }), 404

        return jsonify({
            "message": "Status berhasil diperbarui"
        }), 200

    finally:
        conn.close()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
