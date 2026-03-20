"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCampus = exports.updateCampus = exports.addCampus = exports.getCampusById = exports.getCampuses = void 0;
const connectDb_1 = require("../database/connectDb");
const getCampuses = async (req, res) => {
    try {
        const results = await connectDb_1.pool.query(`SELECT id, name , county_code FROM campuses`);
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getCampuses = getCampuses;
const getCampusById = async (req, res) => {
    try {
        const { id } = req.params;
        const results = await connectDb_1.pool.query(`SELECT * FROM campuses WHERE id = $1`, [id]);
        if (results.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No campuses found" });
        }
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getCampusById = getCampusById;
const addCampus = async (req, res) => {
    try {
        const { name, county_code } = req.body;
        if (!name || !county_code) {
            return res.status(400).json({ success: false, message: "Please provide name and county code" });
        }
        //check if campus already exists
        const existingCampus = await connectDb_1.pool.query(`SELECT * FROM campuses WHERE name = $1 AND county_code = $2`, [name, county_code]);
        if (existingCampus.rows.length > 0) {
            return res.status(400).json({ success: false, message: "Campus already exists" });
        }
        //check if county code exists
        const existingCounty = await connectDb_1.pool.query(`SELECT * FROM counties WHERE county_code = $1`, [county_code]);
        if (existingCounty.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No counties found" });
        }
        const results = await connectDb_1.pool.query(`INSERT INTO campuses (name, county_code) VALUES ($1, $2)`, [name, county_code]);
        res.status(201).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.addCampus = addCampus;
const updateCampus = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, county_code } = req.body;
        if (!name || !county_code) {
            return res.status(400).json({ success: false, message: "Please provide name and county code" });
        }
        //check if campus already exists
        const existingCampus = await connectDb_1.pool.query(`SELECT * FROM campuses WHERE name = $1 AND county_code = $2`, [name, county_code]);
        if (existingCampus.rows.length > 0) {
            return res.status(400).json({ success: false, message: "Campus already exists" });
        }
        //check if county code exists
        const existingCounty = await connectDb_1.pool.query(`SELECT * FROM counties WHERE county_code = $1`, [county_code]);
        if (existingCounty.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No counties found" });
        }
        const results = await connectDb_1.pool.query(`UPDATE campuses SET name = $1, county_code = $2 WHERE id = $3`, [name, county_code, id]);
        if (results.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No campuses found" });
        }
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.updateCampus = updateCampus;
const deleteCampus = async (req, res) => {
    try {
        const { id } = req.params;
        const results = await connectDb_1.pool.query(`DELETE FROM campuses WHERE id = $1`, [id]);
        if (results.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No campuses found" });
        }
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.deleteCampus = deleteCampus;
