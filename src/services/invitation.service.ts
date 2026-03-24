import {pool} from "../database/connectDb";
import {invitationCodeSchema} from "../schemas/schemaCheck";
import {formatZodError} from "../utils/formatZodError";
import {InvitationCode} from "../types/types";

export const createInvitationCode = async (invitationCode: InvitationCode) => {
    const parsed = invitationCodeSchema.safeParse(invitationCode);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error)
        }
    }

    const { code, league_id, max_uses, expires_at, created_by } = parsed.data;
    //check if they are not empty strings
    if(code === "" || league_id === "" || max_uses === undefined || expires_at === undefined || created_by === ""){
        return {
            success: false,
            message: "All fields are required"
        }
    }
    


    const query = `INSERT INTO invitation_codes (code, league_id, max_uses, expires_at, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *`;
    const values = [code, league_id, max_uses, expires_at, created_by];

    const client = await pool.connect();

    try {
        //check if invitation code already exists
        const checkInvitationCode = await client.query(`SELECT * FROM invitation_codes WHERE code = $1`, [code]);
        if (checkInvitationCode.rows.length > 0) {
            return {
                success: false,
                message: "Invitation code already exists"
            }
        }

        //check if league id is valid
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [league_id]);
        if (checkLeague.rows.length === 0) {
            return {
                success: false,
                message: "Invalid league id"
            }
        }
        //check if league requires invitation code = true in leagues
        const checkLeagueInvitationCodeRequired = await client.query(`SELECT * FROM leagues WHERE id = $1 AND requires_invite = true`, [league_id]);
        if (checkLeagueInvitationCodeRequired.rows.length === 0) {
            return {
                success: false,
                message: "League does not require an invitation code"
            }
        }
        const result = await client.query(query, values);

        return {
            success: true,
            message: "Invitation code created successfully",
            data: result.rows[0]
        };

    } catch (error: any) {

        return {
            success: false,
            message: error?.message
        };

    } finally {
        client.release();
    }
}

export const updateInvitationCode = async (id: string, input: any) => {
    const parsed = invitationCodeSchema.partial().safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error)
        }
    }

    const { code, league_id, max_uses, expires_at } = parsed.data;

     const client = await pool.connect();
    try{
        let fields = []
        let values = []
        let index = 1

        if(code && code !== ""){
            fields.push(`code = $${index}`)
            values.push(code)
            index++
        }
        if(league_id && league_id !== ""){
            //check if league exists
            const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [league_id]);
            if (checkLeague.rows.length === 0) {
                return {
                    success: false,
                    message: "Invalid league id"
                }
            }
            //check if league requires invitation code = true in leagues
            const checkLeagueInvitationCodeRequired = await client.query(`SELECT * FROM leagues WHERE id = $1 AND requires_invite = true`, [league_id]);
            if (checkLeagueInvitationCodeRequired.rows.length === 0) {
                return {
                    success: false,
                    message: "League does not require an invitation code"
                }
            }
            fields.push(`league_id = $${index}`)
            values.push(league_id)
            index++
        }
        if(max_uses){
            fields.push(`max_uses = $${index}`)
            values.push(max_uses)
            index++
        }
        if(expires_at){
            fields.push(`expires_at = $${index}`)
            values.push(expires_at)
            index++
        }

        if(fields.length === 0){
            return {
                success: false,
                message: "No fields to update"
            }
        }

        const query = `UPDATE invitation_codes SET ${fields.join(", ")} WHERE id = $${index} RETURNING *`;
        values.push(id)
        const result = await client.query(query, values);

        return {
            success: true,
            message: "Invitation code updated successfully",
            data: result.rows[0]
        };

        
    } catch (error) {

        return {
            success: false,
            message: "Failed to update invitation code"
        };

    } finally {
        client.release();
    }
}

export const deleteInvitationCode = async (id: string) => {
    const client = await pool.connect();
    try{
        const query = `DELETE FROM invitation_codes WHERE id = $1 RETURNING *`;
        const result = await client.query(query, [id]);

        if (result.rows.length === 0) {
            return {
                success: false,
                message: "Invitation code not found"
            }
        }

        return {
            success: true,
            message: "Invitation code deleted successfully",
            data: result.rows[0]
        };

    } catch (error) {

        return {
            success: false,
            message: "Failed to delete invitation code"
        };

    } finally {
        client.release();
    }
}

export const getInvitationCode = async (id: string) => {
    const client = await pool.connect();
    try{
        const query = `SELECT * FROM invitation_codes WHERE id = $1`;
        const result = await client.query(query, [id]);

        if (result.rows.length === 0) {
            return {
                success: false,
                message: "Invitation code not found"
            }
        }

        return {
            success: true,
            message: "Invitation code found",
            data: result.rows[0]
        };

    } catch (error) {

        return {
            success: false,
            message: "Failed to get invitation code"
        };

    } finally {
        client.release();
    }
}

export const getInvitationCodeByCode = async (code: string) => {
    const client = await pool.connect();
    try{
        const query = `SELECT * FROM invitation_codes WHERE code = $1`;
        const result = await client.query(query, [code]);

        if (result.rows.length === 0) {
            return {
                success: false,
                message: "Invitation code not found"
            }
        }

        return {
            success: true,
            message: "Invitation code found",
            data: result.rows[0]
        };

    } catch (error) {

        return {
            success: false,
            message: "Failed to get invitation code"
        };

    } finally {
        client.release();
    }
}