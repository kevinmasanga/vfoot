import { pool } from "../database/connectDb";

export const getAllCounties = async () => {
    try {
        const results = await pool.query(`SELECT * FROM counties`);
        return { success: true, data: results.rows };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};

export const getCountyByCode = async (code: string) => {
    try {
        const results = await pool.query(`SELECT * FROM counties WHERE county_code = $1`, [code]);
        if (results.rowCount === 0) return { success: false, message: "County not found" };
        return { success: true, data: results.rows[0] };
    } catch (err: any) {
        return { success: false, message: err.message };
    }
};
