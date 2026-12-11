require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "school_lab_inventory",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const allowedStatuses = ["Working", "Under Repair", "Damaged", "Missing"];
const allowedConditions = ["Excellent", "Good", "Fair", "Poor"];

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, message: "Server and database are connected." });
  } catch (error) {
    res.status(500).json({ ok: false, message: error.message });
  }
});

app.get("/api/dashboard", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'Working') AS working,
        SUM(status = 'Under Repair') AS repair,
        SUM(status IN ('Damaged','Missing')) AS damaged_missing
      FROM devices
    `);

    const [categories] = await pool.query(`
      SELECT device_type, COUNT(*) AS count
      FROM devices
      GROUP BY device_type
      ORDER BY count DESC
    `);

    res.json({
      stats: rows[0],
      categories
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/devices", async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    let sql = `
      SELECT *
      FROM devices
    `;
    const params = [];

    if (search) {
      sql += `
        WHERE inventory_code LIKE ?
           OR device_type LIKE ?
           OR device_name LIKE ?
           OR brand LIKE ?
           OR model LIKE ?
           OR location LIKE ?
           OR position_name LIKE ?
           OR serial_number LIKE ?
      `;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term, term, term);
    }

    sql += " ORDER BY id DESC";

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/devices/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM devices WHERE id = ?",
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Device not found." });
    }

    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/devices", async (req, res) => {
  try {
    const {
      inventory_code,
      device_type,
      device_name,
      brand,
      model,
      serial_number,
      location,
      position_name,
      status,
      item_condition,
      remarks
    } = req.body;

    if (!inventory_code || !device_type || !device_name) {
      return res.status(400).json({
        message: "Inventory ID, device type and device name are required."
      });
    }

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status." });
    }

    if (item_condition && !allowedConditions.includes(item_condition)) {
      return res.status(400).json({ message: "Invalid condition." });
    }

    const [result] = await pool.query(
      `INSERT INTO devices
      (inventory_code, device_type, device_name, brand, model, serial_number,
       location, position_name, status, item_condition, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        inventory_code,
        device_type,
        device_name,
        brand || null,
        model || null,
        serial_number || null,
        location || "Computer Lab 01",
        position_name || null,
        status || "Working",
        item_condition || "Good",
        remarks || null
      ]
    );

    const [newDevice] = await pool.query(
      "SELECT * FROM devices WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(newDevice[0]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "That inventory ID already exists."
      });
    }
    res.status(500).json({ message: error.message });
  }
});

app.put("/api/devices/:id", async (req, res) => {
  try {
    const {
      inventory_code,
      device_type,
      device_name,
      brand,
      model,
      serial_number,
      location,
      position_name,
      status,
      item_condition,
      remarks
    } = req.body;

    if (!inventory_code || !device_type || !device_name) {
      return res.status(400).json({
        message: "Inventory ID, device type and device name are required."
      });
    }

    await pool.query(
      `UPDATE devices SET
        inventory_code = ?,
        device_type = ?,
        device_name = ?,
        brand = ?,
        model = ?,
        serial_number = ?,
        location = ?,
        position_name = ?,
        status = ?,
        item_condition = ?,
        remarks = ?
       WHERE id = ?`,
      [
        inventory_code,
        device_type,
        device_name,
        brand || null,
        model || null,
        serial_number || null,
        location || "Computer Lab 01",
        position_name || null,
        status || "Working",
        item_condition || "Good",
        remarks || null,
        req.params.id
      ]
    );

    const [rows] = await pool.query(
      "SELECT * FROM devices WHERE id = ?",
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Device not found." });
    }

    res.json(rows[0]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "That inventory ID already exists."
      });
    }
    res.status(500).json({ message: error.message });
  }
});

app.delete("/api/devices/:id", async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM devices WHERE id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Device not found." });
    }

    res.json({ message: "Device deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/maintenance", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        m.*,
        d.inventory_code,
        d.device_name
      FROM maintenance m
      JOIN devices d ON d.id = m.device_id
      ORDER BY m.id DESC
    `);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/api/maintenance", async (req, res) => {
  try {
    const {
      device_id,
      problem,
      repair_action,
      cost,
      reported_date,
      completed_date,
      status
    } = req.body;

    if (!device_id || !problem || !reported_date) {
      return res.status(400).json({
        message: "Device, problem and reported date are required."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO maintenance
      (device_id, problem, repair_action, cost, reported_date, completed_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        device_id,
        problem,
        repair_action || null,
        Number(cost || 0),
        reported_date,
        completed_date || null,
        status || "Open"
      ]
    );

    const newStatus =
      status === "Completed" ? "Working" : "Under Repair";

    await pool.query(
      "UPDATE devices SET status = ? WHERE id = ?",
      [newStatus, device_id]
    );

    const [rows] = await pool.query(
      `SELECT m.*, d.inventory_code, d.device_name
       FROM maintenance m
       JOIN devices d ON d.id = m.device_id
       WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`School Lab Inventory running at http://localhost:${PORT}`);
});