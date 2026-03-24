import { pool } from "../database/connectDb";

export const getAllCampuses = async () => {
    try {
        const results = await pool.query(`SELECT id, name, county_code FROM campuses`);
        return { success: true, data: results.rows };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};

export const getCampusById = async (id: string) => {
    try {
        const results = await pool.query(`SELECT * FROM campuses WHERE id = $1`, [id]);
        if (results.rowCount === 0) return { success: false, message: "Campus not found" };
        return { success: true, data: results.rows[0] };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};

export const createCampus = async (name: string, county_code: number) => {
    try {
        const existingCampus = await pool.query(
            `SELECT * FROM campuses WHERE name = $1 AND county_code = $2`,
            [name, county_code]
        );
        if (existingCampus.rows.length > 0) return { success: false, message: "Campus already exists" };

        const existingCounty = await pool.query(`SELECT * FROM counties WHERE county_code = $1`, [county_code]);
        if (existingCounty.rowCount === 0) return { success: false, message: "County not found" };

        const results = await pool.query(
            `INSERT INTO campuses (name, county_code) VALUES ($1, $2) RETURNING *`,
            [name, county_code]
        );
        return { success: true, data: results.rows[0] };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};

export const updateCampus = async (id: string, name: string, county_code: number) => {
    try {
        const existingCounty = await pool.query(`SELECT * FROM counties WHERE county_code = $1`, [county_code]);
        if (existingCounty.rowCount === 0) return { success: false, message: "No counties found" };

        const results = await pool.query(
            `UPDATE campuses SET name = $1, county_code = $2 WHERE id = $3 RETURNING *`,
            [name, county_code, id]
        );
        if (results.rowCount === 0) return { success: false, message: "Campus not found" };
        return { success: true, data: results.rows[0] };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};

export const deleteCampus = async (id: string) => {
    try {
        const results = await pool.query(`DELETE FROM campuses WHERE id = $1 RETURNING *`, [id]);
        if (results.rowCount === 0) return { success: false, message: "Campus not found" };
        return { success: true, data: results.rows[0] };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};
