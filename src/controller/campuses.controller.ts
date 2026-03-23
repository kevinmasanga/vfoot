import {pool} from "../database/connectDb";
import {Request, Response} from "express"

export const getCampuses = async ( req: Request, res: Response) => {
    try{
        const results = await pool.query(
            `SELECT id, name , county_code FROM campuses`
        )
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }

}

export const getCampusById = async ( req: Request, res: Response) => {
    try{
        const {id} = req.params
        const results = await pool.query(
            `SELECT * FROM campuses WHERE id = $1`,
            [id]
        )
        if(results.rowCount === 0){
            return res.status(404).json({success: false, message: "No campuses found"})
        }
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }

}

export const addCampus = async ( req: Request, res: Response) => {
    try{
        const {name, county_code } = req.body

        if(!name || !county_code){
            return res.status(400).json({success: false, message: "Please provide name and county code"})
        }
        //check if campus already exists
        const existingCampus = await pool.query(
            `SELECT * FROM campuses WHERE name = $1 AND county_code = $2`,
            [name, county_code]
        )
        if(existingCampus.rows.length  > 0){
            return res.status(400).json({success: false, message: "Campus already exists"})
        }
        //check if county code exists

        const existingCounty = await pool.query(
            `SELECT * FROM counties WHERE county_code = $1`,
            [county_code]
        )
        if(existingCounty.rowCount === 0){
            return res.status(404).json({success: false, message: "No counties found"})
        }
        const results = await pool.query(
            `INSERT INTO campuses (name, county_code) VALUES ($1, $2)`,
            [name, county_code]
        )
        res.status(201).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }
}

export const updateCampus = async ( req: Request, res: Response) => {
    try{
        const {id} = req.params
        const {name, county_code} = req.body;

        if(!name || !county_code){
            return res.status(400).json({success: false, message: "Please provide name and county code"})
        }
        //check if campus already exists
        const existingCampus = await pool.query(
            `SELECT * FROM campuses WHERE name = $1 AND county_code = $2`,
            [name, county_code]
        )
        if(existingCampus.rows.length  > 0){
            return res.status(400).json({success: false, message: "Campus already exists"})
        }
        //check if county code exists

        const existingCounty = await pool.query(
            `SELECT * FROM counties WHERE county_code = $1`,
            [county_code]
        )
        if(existingCounty.rowCount === 0){
            return res.status(404).json({success: false, message: "No counties found"})
        }
        const results = await pool.query(
            `UPDATE campuses SET name = $1, county_code = $2 WHERE id = $3`,
            [name, county_code, id]
        )
        if(results.rowCount === 0){
            return res.status(404).json({success: false, message: "No campuses found"})
        }
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }
}


export const deleteCampus = async ( req: Request, res: Response) => {
    try{
        const {id} = req.params
        const results = await pool.query(
            `DELETE FROM campuses WHERE id = $1`,
            [id]
        )
        if(results.rowCount === 0){
            return res.status(404).json({success: false, message: "No campuses found"})
        }
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }
}
