import { Request, Response } from "express";
import { 
    getAllCampuses, 
    getCampusById as getServiceCampusById, 
    createCampus, 
    updateCampus as updateServiceCampus, 
    deleteCampus as deleteServiceCampus 
} from "../services/campus.service";

export const getCampuses = async (req: Request, res: Response) => {
    const result = await getAllCampuses();
    if (!result.success) return res.status(500).json(result);
    res.status(200).json(result);
};

export const getCampusById = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const result = await getServiceCampusById(id);
    if (!result.success) return res.status(404).json(result);
    res.status(200).json(result);
};

export const addCampus = async (req: Request, res: Response) => {
    const { name, county_code } = req.body;
    if (!name || !county_code) return res.status(400).json({ success: false, message: "Please provide name and county code" });
    
    const result = await createCampus(name, county_code);
    if (!result.success) return res.status(400).json(result);
    res.status(201).json(result);
};

export const updateCampus = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { name, county_code } = req.body;
    if (!name || !county_code) return res.status(400).json({ success: false, message: "Please provide name and county code" });

    const result = await updateServiceCampus(id, name, county_code);
    if (!result.success) return res.status(400).json(result);
    res.status(200).json(result);
};

export const deleteCampus = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const result = await deleteServiceCampus(id);
    if (!result.success) return res.status(404).json(result);
    res.status(200).json(result);
};
