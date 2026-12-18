import { OAuth2Client, type TokenPayload } from "google-auth-library";

const googleClient = new OAuth2Client();

export const verifyGoogleIdToken = async (
  idToken: string,
  clientId: string,
): Promise<TokenPayload | null> => {
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: clientId });
    return ticket.getPayload() ?? null;
  } catch {
    return null;
  }
};
