import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export type SessionData = {
  user?: {
    id: string;
    email: string;
    display_name: string | null;
  };
};

export const sessionOptions: SessionOptions = {
  password:
    process.env.SESSION_SECRET ||
    "demo_only_session_secret_change_for_production_xxxxxxxx",
  cookieName: "pos_session",
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}
