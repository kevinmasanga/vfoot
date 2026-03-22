import {Request, Response} from "express";
import {createInvitationCode, updateInvitationCode, deleteInvitationCode, getInvitationCode, getInvitationCodeByCode} from "../modules/invitationCodes/invitation.codes";

export const createInvitationCodeController = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        const created_by = user?.id;
        const result = await createInvitationCode({...req.body, created_by});
        if(result.success){
            return res.status(200).json(result);
        }
        return res.status(400).json(result);
    } catch (error) {
        return res.status(500).json({success: false, message: "Internal server error"});
    }
}

export const updateInvitationCodeController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await updateInvitationCode(id as string, req.body);
        if(result.success){
            return res.status(200).json(result);
        }
        return res.status(400).json(result);
    } catch (error) {
        return res.status(500).json({success: false, message: "Internal server error"});
    }
}

export const deleteInvitationCodeController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await deleteInvitationCode(id as string);
        if(result.success){
            return res.status(200).json(result);
        }
        return res.status(400).json(result);
    } catch (error) {
        return res.status(500).json({success: false, message: "Internal server error"});
    }
}

export const getInvitationCodeController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await getInvitationCode(id as string);
        if(result.success){
            return res.status(200).json(result);
        }
        return res.status(400).json(result);
    } catch (error) {
        return res.status(500).json({success: false, message: "Internal server error"});
    }
}

export const getInvitationCodeByCodeController = async (req: Request, res: Response) => {
    try {
        const code = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
        const result = await getInvitationCodeByCode(code as string);
        if(result.success){
            return res.status(200).json(result);
        }
        return res.status(400).json(result);
    } catch (error) {
        return res.status(500).json({success: false, message: "Internal server error"});
    }
}