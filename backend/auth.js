import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import db from './database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export async function registerUser(username, password) {
  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await db.runAsync(
      'INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)',
      [id, username, passwordHash]
    );
    return { id, username };
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      throw new Error('Username already exists');
    }
    throw error;
  }
}

export async function loginUser(username, password) {
  const user = await db.getAsync(
    'SELECT id, username, password_hash FROM users WHERE username = ?',
    [username]
  );

  if (!user) {
    throw new Error('Invalid username or password');
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid username or password');
  }

  const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, {
    expiresIn: '7d',
  });

  return { token, userId: user.id, username: user.username };
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: error.message });
  }
}
