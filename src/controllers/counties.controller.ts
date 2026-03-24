import { Request, Response } from "express";
import { getAllCounties, getCountyByCode as getServiceCountyByCode } from "../services/county.service";

export const getCounties = async (req: Request, res: Response) => {
    const result = await getAllCounties();
    if (!result.success) return res.status(500).json(result);
    res.status(200).json(result);
};

export const getCountyByCode = async (req: Request, res: Response) => {
    const code = req.params.code as string;
    const result = await getServiceCountyByCode(code);
    if (!result.success) return res.status(404).json(result);
    res.status(200).json(result);
};