export interface Person {
  id?: string;
  username: string;
  email: string;
  phone?: string;
  password_hash: string;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
  is_verified?: boolean;
  fcm_token?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface User extends Person {
  registration_status?:
  | "NOT_STARTED" //sign up local
  | "STEP_1_COMPLETED"  //personal details
  | "STEP_2_COMPLETED" //identity verification
  | "STEP_3_COMPLETED"  //campus selection and student status
  | "PAYMENT_PENDING" //wallet activation and payment
  | "PAYMENT_CONFIRMED" //payment confirmed
  | "ACTIVE"; //fully activate account
}

export interface JwtPayload {
  id: string,
  username: string,
  email: string,
  role: "USER" | "ADMIN" | "SUPER_ADMIN"

}

export interface LoginPayload {
  email: string,
  password: string,
  fcm_token?: string
}

export interface personalDetails {
  user_id: string,
  full_name?: string,
  pes_game_name?: string,
  team_name: string,
  konami_id: string
}

export interface Leagues {
  id?: string,
  title: string,
  campus_id: string,
  type: 'CAMPUS' | 'NATIONAL',
  category: 'year 1' | 'year 2' | 'year 3' | 'year 4' | 'z league',
  season: number,
  year: number,
  status: 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSED' | 'PLAY_OFF' | 'FINAL',
  start_date: Date,
  end_date: Date,
  max_players?: number,
  requires_invite?: boolean,
  created_at?: Date,
  updated_at?: Date
}

export interface LeaguePlayers {
  id?: string,
  league_id: string,
  user_id: string,
  matches_played: number,
  wins: number,
  draws: number,
  losses: number,
  goals_for: number,
  goals_against: number,
  points: number,
  joined_at: Date,
  created_at?: Date,
  updated_at?: Date
}

export interface InvitationCode {
  id?: string,
  code: string,
  league_id: string,
  created_by: string,
  max_uses: number,
  used_count: number,
  is_active: boolean,
  expires_at: Date,
  created_at?: Date,
  updated_at?: Date
}

export interface tournaments {
  id?: string,
  name?: string,
  league_id: string,
  max_players: number,
  status: 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSED' | 'PLAY_OFF' | 'FINAL',
  requires_invite: boolean,
  start_date: Date,
  end_date: Date,
  created_at?: Date,
  updated_at?: Date
}

export interface tournamentPlayers {
  id?: string,
  tournament_id: string,
  user_id: string,
  seed: number,
  eliminated?: boolean,
  
}
export interface tournamentMatches {
  id?: string,
  tournament_id: string,
  round: number,
  player1_id: string,
  player2_id: string,
  winner_id: string,
  status: 'PENDING' | 'COMPLETED',
  created_at?: Date,
  updated_at?: Date
}
export interface tournamentResult {
  id?: string,
  match_id: string,
  submitted_by: string,
  player1_score: number,
  player2_score: number,
  screenshot_url?: string,
  created_at?: Date,
  updated_at?: Date
}

  