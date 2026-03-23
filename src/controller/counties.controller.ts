import {pool} from "../database/connectDb";
import {Request, Response} from "express"

export const getCounties = async ( req: Request, res: Response) => {
    try{
        const results = await pool.query(
            `SELECT * FROM counties`
        )
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }
}

export const getCountyByCode = async ( req: Request, res: Response) => {
    try{
        const {code} = req.params
        const results = await pool.query(
            `SELECT * FROM counties WHERE county_code = $1`,
            [code]
        )
        if(results.rowCount === 0){
            return res.status(404).json({success: false, message: "No counties found"})
        }
        res.status(200).json({success: true, data: results.rows})
    }catch(err: any){
        res.status(500).json({success: false, message: err.message})
    }
}