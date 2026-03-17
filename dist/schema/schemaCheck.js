"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.leaguePlayersSchema = exports.leaguesSchema = exports.tournamentSchema = exports.mpesaPaymentTriggerSchema = exports.mpesaStkPayload = exports.step3SubmissionSchema = exports.step2SubmissionSchema = exports.step1SubmissionSchema = exports.userSchema = void 0;
const zod_1 = require("zod");
exports.userSchema = zod_1.z.object({
    id: zod_1.z.string().uuid().optional(),
    username: zod_1.z.string().min(3).max(50),
    email: zod_1.z.string().email().max(120),
    phone: zod_1.z.string().max(20).optional(),
    password: zod_1.z.string(),
    role: zod_1.z.enum(["USER", "ADMIN", "SUPER_ADMIN"]).default("USER"),
    registration_status: zod_1.z.enum([
        "NOT_STARTED",
        "STEP_1_COMPLETED",
        "STEP_2_COMPLETED",
        "KYC_APPROVED",
        "KYC_REJECTED",
        "STEP_3_COMPLETED",
        "PAYMENT_PENDING",
        "PAYMENT_CONFIRMED",
        "ACTIVE"
    ]).default("NOT_STARTED"),
    secret_code: zod_1.z.string().optional(),
    is_verified: zod_1.z.boolean().default(false),
    created_at: zod_1.z.date().default(() => new Date()),
    updated_at: zod_1.z.date().default(() => new Date()),
});
exports.step1SubmissionSchema = zod_1.z.object({
    user_id: zod_1.z.string().uuid(),
    full_name: zod_1.z.string().optional(),
    pes_game_name: zod_1.z.string().optional(),
    team_name: zod_1.z.string(),
    konami_id: zod_1.z.string(),
    konami_username: zod_1.z.string().optional()
});
exports.step2SubmissionSchema = zod_1.z.object({
    user_id: zod_1.z.string().uuid(),
    id_front_url: zod_1.z.string(),
    id_back_url: zod_1.z.string(),
    selfie_url: zod_1.z.string(),
    date_of_birth: zod_1.z.string(),
    nationality: zod_1.z.string(),
    status: zod_1.z.enum(["ACTIVE", "PENDING"]).default("PENDING")
});
exports.step3SubmissionSchema = zod_1.z.object({
    user_id: zod_1.z.string().uuid(),
    county_code: zod_1.z.number(),
    campus_id: zod_1.z.string().uuid(),
    registration_number: zod_1.z.string().min(3),
    year_of_study: zod_1.z.number().int().min(1).max(10),
    department: zod_1.z.string().min(2),
    invitation_code: zod_1.z.string().optional(),
    id_number: zod_1.z.string().min(5)
});
exports.mpesaStkPayload = zod_1.z.object({
    BusinessShortCode: zod_1.z.string().min(4),
    Password: zod_1.z.string().min(4),
    Timestamp: zod_1.z.string(),
    TransactionType: zod_1.z.string(),
    Amount: zod_1.z.number().int().min(1),
    PartyA: zod_1.z.string().min(10),
    PartyB: zod_1.z.string().min(3),
    PhoneNumber: zod_1.z.string().min(10),
    CallBackURL: zod_1.z.string(),
    AccountReference: zod_1.z.string(),
    TransactionDesc: zod_1.z.string(),
});
exports.mpesaPaymentTriggerSchema = zod_1.z.object({
    user_id: zod_1.z.string().uuid(),
    amount: zod_1.z.number().positive(),
    phone: zod_1.z.string().min(10)
});
//optional for update
exports.tournamentSchema = zod_1.z.object({
    title: zod_1.z.string().optional(),
    type: zod_1.z.enum(["campus", "national"]).optional(),
    campus_id: zod_1.z.string().uuid().optional(),
    year: zod_1.z.number().int().min(2000).max(2100).optional(),
    status: zod_1.z.enum(["upcoming", "ongoing", "completed"]).optional(),
    match_type: zod_1.z.string().optional(),
    group_size: zod_1.z.number().int().min(2).max(10).optional(),
    knockout_stages: zod_1.z.boolean().optional(),
    rules: zod_1.z.object({}).optional()
});
//optional for update
exports.leaguesSchema = zod_1.z.object({
    id: zod_1.z.string().uuid().optional(),
    title: zod_1.z.string().optional(),
    campus_id: zod_1.z.string().uuid().optional(),
    category: zod_1.z.enum(["year 1", "year 2", "year 3", "year 4", "z league"]).optional(),
    season: zod_1.z.number().int().positive().optional(),
    year: zod_1.z.number().int().min(2000).max(2100).optional(),
    status: zod_1.z.enum(["REGISTRATION_OPEN", "REGISTRATION_CLOSED", "PLAY_OFF", "FINAL"]).optional(),
    max_players: zod_1.z.number().int().positive().optional(),
    start_date: zod_1.z.string().refine(val => !isNaN(Date.parse(val)), {
        message: "Invalid date format"
    }).transform(val => new Date(val)).optional(),
    end_date: zod_1.z.string().refine(val => !isNaN(Date.parse(val)), {
        message: "Invalid date format"
    }).transform(val => new Date(val)).optional(),
    created_at: zod_1.z.date().optional(),
    updated_at: zod_1.z.date().optional()
});
exports.leaguePlayersSchema = zod_1.z.object({
    id: zod_1.z.string().uuid().optional(),
    league_id: zod_1.z.string().uuid(),
    user_id: zod_1.z.string().uuid(),
    matches_played: zod_1.z.number().int().min(0),
    wins: zod_1.z.number().int().min(0),
    draws: zod_1.z.number().int().min(0),
    losses: zod_1.z.number().int().min(0),
    goals_for: zod_1.z.number().int().min(0),
    goals_against: zod_1.z.number().int().min(0),
    points: zod_1.z.number().int().min(0),
    joined_at: zod_1.z.date(),
    created_at: zod_1.z.date().optional(),
    updated_at: zod_1.z.date().optional()
});
