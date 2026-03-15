export type Child = { id: number; name: string };

export type Mood = "calm" | "upset" | "overtired";
export type SleepKind = "night" | "nap";

export type SleepSession = {
  id: number;
  child_id: number;
  start_at: string;   // ISO string from backend
  end_at?: string | null;
  kind: SleepKind;
  mood?: Mood | null;
  note?: string | null;
};

// Auth types
export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
};

