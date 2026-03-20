"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCountyByCode = exports.getCounties = void 0;
const connectDb_1 = require("../database/connectDb");
const getCounties = async (req, res) => {
    try {
        const results = await connectDb_1.pool.query(`SELECT * FROM counties`);
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getCounties = getCounties;
const getCountyByCode = async (req, res) => {
    try {
        const { code } = req.params;
        const results = await connectDb_1.pool.query(`SELECT * FROM counties WHERE county_code = $1`, [code]);
        if (results.rowCount === 0) {
            return res.status(404).json({ success: false, message: "No counties found" });
        }
        res.status(200).json({ success: true, data: results.rows });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getCountyByCode = getCountyByCode;
