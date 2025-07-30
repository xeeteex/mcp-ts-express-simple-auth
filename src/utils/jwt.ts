import jwt from "jsonwebtoken";

const JWT_SECRET_TOKEN = process.env.JWT_SECRET || "abcde12345";
if (!JWT_SECRET_TOKEN) {
      throw new Error('JWT_SECRET_TOKEN environment variable is not defined');
    }

export interface JwtPayload {
  id: string;
  username:string;
  email:string;
}

export function generateToken (payload: JwtPayload): string{
  return jwt.sign(payload, JWT_SECRET_TOKEN, {expiresIn: '7d'});
}

export function verifyToken(token:string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET_TOKEN) as JwtPayload;
  } catch (error) {
    console.error('❌ Token verification error:', error);
    return null;
  }
}