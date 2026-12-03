// OAuth2Client from google-auth-library is the same class as googleapis'
// google.auth.OAuth2, without the rest of googleapis (every Google API). Importing
// googleapis made `tsc` need ~1.4 GB of memory, more than a 2 GB server has for it.
import { OAuth2Client } from "google-auth-library";
import dotenv from "dotenv";

dotenv.config();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

export const oauth2client = new OAuth2Client(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  "postmessage"
);
