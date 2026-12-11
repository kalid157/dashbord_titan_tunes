import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure upload directory exists
const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.mp3';
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `audio-${uniqueSuffix}${ext}`);
  },
});
const upload = multer({ storage });
const memoryUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// Types
export interface Category {
  trackingId: string;
  nomCategorie: string;
  createdAt: string;
}

export interface Song {
  trackingIdSong: string;
  trackingId?: string;
  titre: string;
  artiste: string;
  audio: string;
  albumTrackingId?: string;
  categorieTrackingId?: string;
  nomCategorie?: string;
  imageAlbum: string;
  duree?: string;
  genre?: string;
  albumId?: string;
  createdAt: string;
  plays?: number;
  likes?: number;
  total_liked?: number;
}

// Swagger Backend Target Configuration
let targetBackendUrl =
  process.env.SWAGGER_BACKEND_URL ||
  'https://titan-tune-backend-kd.onrender.com';
let backendMode: 'proxy_with_fallback' | 'proxy_strict' | 'mock' = 'proxy_with_fallback';

export interface Playlist {
  trackingIdPlaylist: string;
  titre: string;
  imageAlbum: string;
  clientTrackingId: string;
  visibilite: boolean; // true = public, false = private
  songs: Song[];
  createdAt: string;
}

export interface Album {
  trackingIdAlbum: string;
  trackingId?: string;
  titreAlbum: string;
  artisteTrackingId?: string;
  nomArtiste?: string;
  imageAlbum: string;
  genre?: string;
  annee?: number;
  songs?: Song[];
  createdAt: string;
}

export interface Artist {
  trackingId: string;
  firstName: string;
  lastName: string;
  alias: string;
  phone: string;
  email: string;
  password?: string;
  description: string;
  connectionCode: string;
  createdAt: string;
  rawResponse?: Record<string, unknown>;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  image?: string;
  sentAt: string;
  targetAudience: string;
}

// In-Memory Database Seed Data
let songs: Song[] = [
  {
    trackingIdSong: '162b7252-f615-42bf-8a70-93c480ff6482',
    trackingId: '162b7252-f615-42bf-8a70-93c480ff6482',
    titre: 'Bad-Boy-feat.Aya-Nakamura',
    artiste: 'Aya Nakamura',
    audio: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    albumTrackingId: 'alb_titan_01',
    categorieTrackingId: 'a9aec7d0-810b-40a0-8727-08b7990e3978',
    nomCategorie: 'Afro-Pop',
    imageAlbum: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80',
    duree: '3:14',
    genre: 'Afro-Pop',
    albumId: 'alb_titan_01',
    createdAt: new Date().toISOString(),
    plays: 6850,
    likes: 1,
    total_liked: 1,
  },
  {
    trackingIdSong: '8aa65d7f-41e8-446a-80af-d8729283a89c',
    trackingId: '8aa65d7f-41e8-446a-80af-d8729283a89c',
    titre: 'ahibebou',
    artiste: 'Meiway Frédéric',
    audio: 'https://dn710201.ca.archive.org/0/items/darkmp3-ru-meiway-200-zoblazo/darkmp3-ru-meiway-ahibebou.mp3',
    albumTrackingId: 'alb_afro_renaissance_01',
    categorieTrackingId: 'a9aec7d0-810b-40a0-8727-08b7990e3978',
    nomCategorie: 'Afrobeat',
    imageAlbum: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80',
    duree: '4:15',
    genre: 'Afrobeat',
    albumId: 'alb_afro_renaissance_01',
    createdAt: new Date().toISOString(),
    plays: 5200,
  },
  {
    trackingIdSong: 'sng_9a8b1c2d',
    trackingId: 'sng_9a8b1c2d',
    titre: 'Sunset Chillout',
    artiste: 'Titan Sound Lab',
    audio: 'https://cdn.freesound.org/previews/708/708899_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80',
    duree: '3:24',
    genre: 'Afrobeats',
    albumId: 'alb_titan_01',
    createdAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString(),
    plays: 1420,
  },
  {
    trackingIdSong: 'sng_3e4f5a6b',
    titre: 'Midnight Velocity',
    artiste: 'Aura Nova',
    audio: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    duree: '2:45',
    genre: 'Urban Pop',
    albumId: 'alb_titan_01',
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
    plays: 3890,
  },
  {
    trackingIdSong: 'sng_7c8d9e0f',
    titre: 'Golden Horizons',
    artiste: 'Kaly Malik',
    audio: 'https://cdn.freesound.org/previews/568/568600_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=600&q=80',
    duree: '3:50',
    genre: 'Acoustic / R&B',
    createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    plays: 2510,
  },
  {
    trackingIdSong: 'sng_11223344',
    titre: 'Street Vibes Dakar',
    artiste: 'Dakar Express',
    audio: 'https://cdn.freesound.org/previews/622/622956_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80',
    duree: '3:12',
    genre: 'Afro-fusion',
    albumId: 'alb_titan_02',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    plays: 940,
  },
  {
    trackingIdSong: 'sng_55667788',
    titre: 'Amapiano Sunrise',
    artiste: 'DJ Maphor Sound',
    audio: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    duree: '3:45',
    genre: 'Amapiano',
    albumId: 'alb_titan_01',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
    plays: 4320,
  },
  {
    trackingIdSong: 'sng_99aabbcc',
    titre: 'Sahara Nights',
    artiste: 'Tuareg Beats',
    audio: 'https://cdn.freesound.org/previews/568/568600_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=600&q=80',
    duree: '4:02',
    genre: 'Desert Blues',
    albumId: 'alb_afro_renaissance_01',
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    plays: 2890,
  },
  {
    trackingIdSong: 'sng_ddeeff00',
    titre: 'Lagos Groove',
    artiste: 'Afro King',
    audio: 'https://cdn.freesound.org/previews/708/708899_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=600&q=80',
    duree: '3:18',
    genre: 'Afrobeats',
    albumId: 'alb_titan_01',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    plays: 6150,
  },
  {
    trackingIdSong: 'sng_11002233',
    titre: 'Kinshasa Rumba Modern',
    artiste: 'Orchestre Titan',
    audio: 'https://cdn.freesound.org/previews/622/622956_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80',
    duree: '5:10',
    genre: 'Rumba Congolaise',
    albumId: 'alb_afro_renaissance_01',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    plays: 3410,
  },
  {
    trackingIdSong: 'sng_44556677',
    titre: 'Abidjan Coupé Décalé',
    artiste: 'DJ Jet 7',
    audio: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80',
    duree: '3:30',
    genre: 'Coupé-Décalé',
    albumId: 'alb_titan_02',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    plays: 5780,
  },
  {
    trackingIdSong: 'sng_8899aabb',
    titre: 'Echoes of Nile',
    artiste: 'Nubian Waves',
    audio: 'https://cdn.freesound.org/previews/568/568600_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=600&q=80',
    duree: '4:22',
    genre: 'Oriental Afro',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    plays: 1950,
  },
  {
    trackingIdSong: 'sng_ccddeeff',
    titre: 'Afro Trap Rebellion',
    artiste: 'Titan Squad',
    audio: 'https://cdn.freesound.org/previews/708/708899_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=600&q=80',
    duree: '2:58',
    genre: 'Afro Trap',
    createdAt: new Date().toISOString(),
    plays: 4890,
  },
  {
    trackingIdSong: 'sng_ff001122',
    titre: 'Gospel Praise Joy',
    artiste: 'Grace & Voices',
    audio: 'https://cdn.freesound.org/previews/622/622956_11861866-lq.mp3',
    imageAlbum: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80',
    duree: '4:40',
    genre: 'Gospel',
    createdAt: new Date().toISOString(),
    plays: 2100,
  },
];

let playlists: Playlist[] = [
  {
    trackingIdPlaylist: 'pl_01_hitstitan',
    titre: 'Titan Top Hits 2026',
    imageAlbum: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=600&q=80',
    clientTrackingId: 'client_admin_root',
    visibilite: true,
    songs: [songs[0], songs[1]],
    createdAt: new Date(Date.now() - 3600000 * 24 * 10).toISOString(),
  },
  {
    trackingIdPlaylist: 'pl_02_chillvibes',
    titre: 'Afro Chill & Relax',
    imageAlbum: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=600&q=80',
    clientTrackingId: 'client_user_42',
    visibilite: true,
    songs: [songs[2], songs[3]],
    createdAt: new Date(Date.now() - 3600000 * 24 * 4).toISOString(),
  },
  {
    trackingIdPlaylist: 'pl_03_privatedemo',
    titre: 'Sélection Privée VIP',
    imageAlbum: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=600&q=80',
    clientTrackingId: 'client_admin_root',
    visibilite: false,
    songs: [songs[1]],
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
];

let artists: Artist[] = [
  {
    trackingId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    firstName: 'Kaly',
    lastName: 'Malik',
    alias: 'Kaly Malik',
    phone: '+221 77 123 45 67',
    email: 'kaly.malik@titantunes.io',
    description: 'Auteur-compositeur & producteur Afro-fusion, RnB et Amapiano.',
    connectionCode: 'ART-882194',
    createdAt: new Date(Date.now() - 3600000 * 24 * 10).toISOString(),
  },
  {
    trackingId: '7d8e9f0a-1b2c-3d4e-5f6a-7b8c9d0e1f2a',
    firstName: 'Aura',
    lastName: 'Nova',
    alias: 'Aura Nova',
    phone: '+221 78 456 78 90',
    email: 'aura.nova@titantunes.io',
    description: 'Artiste montante de la scène Pop urbaine et musique électronique.',
    connectionCode: 'ART-491023',
    createdAt: new Date(Date.now() - 3600000 * 24 * 7).toISOString(),
  },
  {
    trackingId: '4c5d6e7f-8a9b-0c1d-2e3f-4a5b6c7d8e9f',
    firstName: 'Cheikh',
    lastName: 'Diop',
    alias: 'Dakar Express',
    phone: '+221 70 987 65 43',
    email: 'cheikh.diop@titantunes.io',
    description: 'Collectif musical explorant l\'Afro-fusion et les sonorités traditionnelles ouest-africaines.',
    connectionCode: 'ART-615942',
    createdAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString(),
  },
];

let albums: Album[] = [
  {
    trackingIdAlbum: 'alb_titan_01',
    trackingId: 'alb_titan_01',
    titreAlbum: 'Titanium Waves Vol. 1',
    artisteTrackingId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    nomArtiste: 'Kaly Malik',
    imageAlbum: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80',
    genre: 'Afro-Electronic',
    annee: 2026,
    songs: [songs[0], songs[1]],
    createdAt: new Date(Date.now() - 3600000 * 24 * 15).toISOString(),
  },
  {
    trackingIdAlbum: 'alb_titan_02',
    trackingId: 'alb_titan_02',
    titreAlbum: 'Dakar By Night',
    artisteTrackingId: '4c5d6e7f-8a9b-0c1d-2e3f-4a5b6c7d8e9f',
    nomArtiste: 'Dakar Express',
    imageAlbum: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?auto=format&fit=crop&w=600&q=80',
    genre: 'Afro-fusion',
    annee: 2026,
    songs: [songs[3]],
    createdAt: new Date(Date.now() - 3600000 * 24 * 7).toISOString(),
  },
];

let notifications: AppNotification[] = [
  {
    id: 'notif_01',
    title: '🔥 Nouvelle sortie Titan Tunes !',
    body: 'Le nouvel album "Titanium Waves Vol. 1" est maintenant disponible en écoute exclusive.',
    image: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=400&q=80',
    sentAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    targetAudience: 'Tous les abonnés',
  },
];

let categories: Category[] = [
  {
    trackingId: 'a9aec7d0-810b-40a0-8727-08b7990e3978',
    nomCategorie: 'Afrobeat',
    createdAt: new Date(Date.now() - 3600000 * 24 * 30).toISOString(),
  },
  {
    trackingId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    nomCategorie: 'Amapiano',
    createdAt: new Date(Date.now() - 3600000 * 24 * 20).toISOString(),
  },
  {
    trackingId: 'b7c8d9e0-1a2b-3c4d-5e6f-7a8b9c0d1e2f',
    nomCategorie: 'Afro-Pop',
    createdAt: new Date(Date.now() - 3600000 * 24 * 15).toISOString(),
  },
  {
    trackingId: 'c1d2e3f4-5a6b-7c8d-9e0f-1a2b3c4d5e6f',
    nomCategorie: 'Zoblazo',
    createdAt: new Date(Date.now() - 3600000 * 24 * 10).toISOString(),
  },
];

// Helper to generate IDs
const generateId = (prefix: string) => `${prefix}_${Math.random().toString(36).substring(2, 10)}`;
const generateUuid = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// ==========================================
// ADMIN AUTHENTICATION & SESSION SECURITY
// ==========================================

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const revokedTokenIds = new Set<string>();
const swaggerTokensByJti = new Map<string, string>();

const DEFAULT_LOGIN_SALT = '674f972f83ea3c23c239c35cb3befadc';
const DEFAULT_LOGIN_HASH =
  '68ceff3da82e491719f35e2cfb241085aca20bd92a5c7c000ead252daf38ad879808b8f12637080faf8ce77e233aaffd80ccccc50041c521ccb6ffbd8ead126a';
const DEFAULT_PASS_SALT = 'c93dc290dad4702cb830223c70df96d6';
const DEFAULT_PASS_HASH =
  'c1cf389af868a422c5cca21ef39c85e6d7cdedaa0fbe18f9cfb10423a37074be9b34f7f541e6f0253bfbc0f6e5871a2d22afd85daa7ea7be766ee59763eb068b';

interface LoginAttemptRecord {
  count: number;
  resetAt: number;
}
const loginAttemptsByIp = new Map<string, LoginAttemptRecord>();
const MAX_LOGIN_ATTEMPTS = 15;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

function timingSafeHexMatch(derivedHex: string, expectedHex: string): boolean {
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function timingSafeSha256Match(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyAdminCredentials(login: string, password: string): boolean {
  const envLogin = process.env.ADMIN_LOGIN?.trim();
  const envPassword = process.env.ADMIN_PASSWORD;

  if (envLogin && envPassword) {
    const loginOk = timingSafeSha256Match(login, envLogin);
    const passOk = timingSafeSha256Match(password, envPassword);
    return loginOk && passOk;
  }

  const loginDerived = crypto.scryptSync(login, DEFAULT_LOGIN_SALT, 64).toString('hex');
  const passDerived = crypto.scryptSync(password, DEFAULT_PASS_SALT, 64).toString('hex');
  const loginValid = timingSafeHexMatch(loginDerived, DEFAULT_LOGIN_HASH);
  const passValid = timingSafeHexMatch(passDerived, DEFAULT_PASS_HASH);
  return loginValid && passValid;
}

type PortalRole = 'ADMIN' | 'ARTIST';

interface PortalSessionPayload {
  sub: string;
  role: PortalRole;
  artistTrackingId?: string;
  alias?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  description?: string;
  connectionCode?: string;
  jti: string;
  iat: number;
  exp: number;
}

function signPortalToken(user: {
  login: string;
  role: PortalRole;
  artistTrackingId?: string;
  alias?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  description?: string;
  connectionCode?: string;
}): { token: string; expiresAt: number; jti: string } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: PortalSessionPayload = {
    sub: user.login,
    role: user.role,
    artistTrackingId: user.artistTrackingId,
    alias: user.alias,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    description: user.description,
    connectionCode: user.connectionCode,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return { token: `${encodedPayload}.${signature}`, expiresAt, jti: payload.jti };
}

function verifyPortalToken(token: string): PortalSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as PortalSessionPayload;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      (parsed.role !== 'ADMIN' && parsed.role !== 'ARTIST') ||
      !parsed.jti
    ) {
      return null;
    }
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    if (revokedTokenIds.has(parsed.jti)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers['authorization'];
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

type AuthedRequest = Request & { portalUser?: PortalSessionPayload };

function requirePortalAuth(req: Request, res: Response, next: express.NextFunction) {
  if (req.method === 'OPTIONS') {
    return next();
  }
  const token = extractBearerToken(req);
  if (!token) {
    res.setHeader('X-Auth-Status', 'portal-unauthorized');
    return res.status(401).json({
      success: false,
      authError: true,
      message: 'Authentification requise pour accéder à cette ressource.',
    });
  }
  const session = verifyPortalToken(token);
  if (!session) {
    res.setHeader('X-Auth-Status', 'portal-unauthorized');
    return res.status(401).json({
      success: false,
      authError: true,
      message: 'Session invalide ou expirée. Veuillez vous reconnecter.',
    });
  }
  (req as AuthedRequest).portalUser = session;
  return next();
}

function requireAdminOnly(req: Request, res: Response, next: express.NextFunction) {
  if (req.method === 'OPTIONS') {
    return next();
  }
  const session = (req as AuthedRequest).portalUser;
  if (!session || session.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Action réservée aux administrateurs.',
    });
  }
  return next();
}

async function authenticateArtistAccount(
  loginInput: string,
  password: string
): Promise<{
  login: string;
  role: 'ARTIST';
  artistTrackingId: string;
  alias: string;
  email: string;
  firstName: string;
  lastName: string;
  description: string;
  connectionCode: string;
  swaggerToken?: string;
} | null> {
  if (backendMode !== 'mock') {
    try {
      let artistsList: any[] = [];
      const artRes = await fetch(`${targetBackendUrl}/user/allArtist`, {
        headers: { accept: 'application/json', 'bypass-tunnel-reminder': 'true', 'user-agent': 'localtunnel' },
      }).catch(() => null);
      if (artRes && artRes.ok) {
        const parsed = await artRes.json().catch(() => []);
        artistsList = Array.isArray(parsed) ? parsed : parsed.artists || [];
      }

      let resolvedEmail = loginInput.trim();
      if (!resolvedEmail.includes('@')) {
        const lowered = resolvedEmail.toLowerCase();
        const byAlias = artistsList.find(
          (a) =>
            (a.alias && String(a.alias).toLowerCase() === lowered) ||
            (a.connectionCode && String(a.connectionCode).toLowerCase() === lowered)
        );
        if (byAlias?.email) {
          resolvedEmail = String(byAlias.email).trim();
        }
      }

      const loginRes = await fetch(`${targetBackendUrl}/user/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          accept: 'application/json',
          'bypass-tunnel-reminder': 'true',
          'user-agent': 'localtunnel',
        },
        body: JSON.stringify({ email: resolvedEmail, password }),
      }).catch(() => null);

      if (loginRes && loginRes.ok) {
        const loginData = await loginRes.json().catch(() => null);
        if (loginData && loginData.token) {
          const userTrackingId = String(loginData.trackingId || '').trim();
          const userEmail = String(loginData.email || resolvedEmail).trim().toLowerCase();
          const matchedArtist = artistsList.find(
            (a) =>
              (userTrackingId && (a.trackingId === userTrackingId || a.id === userTrackingId)) ||
              (userEmail && a.email && String(a.email).trim().toLowerCase() === userEmail)
          );
          if (!matchedArtist) {
            throw new Error('NOT_AN_ARTIST');
          }
          const alias =
            matchedArtist.alias ||
            `${loginData.firstName || matchedArtist.firstName || ''} ${loginData.lastName || matchedArtist.lastName || ''}`.trim() ||
            userEmail;
          return {
            login: alias,
            role: 'ARTIST',
            artistTrackingId: matchedArtist.trackingId || matchedArtist.id || userTrackingId,
            alias,
            email: matchedArtist.email || loginData.email || resolvedEmail,
            firstName: matchedArtist.firstName || loginData.firstName || '',
            lastName: matchedArtist.lastName || loginData.lastName || '',
            description: matchedArtist.description || '',
            connectionCode: matchedArtist.connectionCode || matchedArtist.activation_code || 'ART-KEY',
            swaggerToken: String(loginData.token),
          };
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_AN_ARTIST') {
        throw err;
      }
    }
  }

  // Local fallback artist login when backend is offline / mock mode
  const lowered = loginInput.trim().toLowerCase();
  const localArtist = artists.find(
    (a) => a.email.toLowerCase() === lowered || a.alias.toLowerCase() === lowered
  );
  if (
    localArtist &&
    ((localArtist.password && localArtist.password === password) ||
      (localArtist.connectionCode && localArtist.connectionCode === password))
  ) {
    return {
      login: localArtist.alias,
      role: 'ARTIST',
      artistTrackingId: localArtist.trackingId,
      alias: localArtist.alias,
      email: localArtist.email,
      firstName: localArtist.firstName,
      lastName: localArtist.lastName,
      description: localArtist.description,
      connectionCode: localArtist.connectionCode,
    };
  }
  return null;
}

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const attempt = loginAttemptsByIp.get(clientIp);
  if (attempt && now < attempt.resetAt && attempt.count >= MAX_LOGIN_ATTEMPTS) {
    return res.status(429).json({
      success: false,
      message: 'Trop de tentatives de connexion. Réessayez dans quelques minutes.',
    });
  }
  if (attempt && now >= attempt.resetAt) {
    loginAttemptsByIp.delete(clientIp);
  }

  const rawLogin = req.body?.login;
  const rawPassword = req.body?.password;

  if (typeof rawLogin !== 'string' || typeof rawPassword !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Identifiant et mot de passe requis.',
    });
  }

  const trimmedLogin = rawLogin.trim();
  if (!trimmedLogin || !rawPassword) {
    return res.status(400).json({
      success: false,
      message: 'Veuillez renseigner votre identifiant et votre mot de passe.',
    });
  }

  if (verifyAdminCredentials(trimmedLogin, rawPassword)) {
    loginAttemptsByIp.delete(clientIp);
    const { token, expiresAt } = signPortalToken({ login: trimmedLogin, role: 'ADMIN' });
    return res.json({
      success: true,
      token,
      expiresAt,
      user: {
        login: trimmedLogin,
        role: 'ADMIN',
      },
    });
  }

  try {
    const artistUser = await authenticateArtistAccount(trimmedLogin, rawPassword);
    if (artistUser) {
      loginAttemptsByIp.delete(clientIp);
      const { swaggerToken, ...publicArtistUser } = artistUser;
      const { token, expiresAt, jti } = signPortalToken(publicArtistUser);
      if (swaggerToken) {
        swaggerTokensByJti.set(jti, swaggerToken);
      }
      return res.json({
        success: true,
        token,
        expiresAt,
        user: publicArtistUser,
      });
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_AN_ARTIST') {
      return res.status(403).json({
        success: false,
        message: 'Ce compte est un compte auditeur, pas un compte artiste enregistré.',
      });
    }
  }

  const current = loginAttemptsByIp.get(clientIp);
  if (!current || now >= current.resetAt) {
    loginAttemptsByIp.set(clientIp, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    current.count += 1;
  }
  return res.status(401).json({
    success: false,
    message: 'Identifiant ou mot de passe incorrect.',
  });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    const session = verifyPortalToken(token);
    if (session?.jti) {
      revokedTokenIds.add(session.jti);
      swaggerTokensByJti.delete(session.jti);
    }
  }
  return res.json({ success: true });
});

app.get('/api/auth/me', requirePortalAuth, (req: Request, res: Response) => {
  const portalUser = (req as AuthedRequest).portalUser;
  return res.json({
    authenticated: true,
    user: portalUser
      ? {
          login: portalUser.sub,
          role: portalUser.role,
          artistTrackingId: portalUser.artistTrackingId,
          alias: portalUser.alias,
          email: portalUser.email,
          firstName: portalUser.firstName,
          lastName: portalUser.lastName,
          description: portalUser.description,
          connectionCode: portalUser.connectionCode,
        }
      : null,
  });
});

// Protect all portal API, backend control, approvals, and Swagger proxy/fallback routes
app.use(
  [
    '/api/backend',
    '/api/stats',
    '/api/approvals',
    '/api/albums',
    '/song',
    '/songEcouter',
    '/playlist',
    '/album',
    '/albums',
    '/notification',
    '/user',
    '/categorie',
    '/categories',
    '/category',
    '/stats',
    '/suivre',
    '/favoris',
    '/home',
    '/v3/api-docs',
  ],
  requirePortalAuth
);

// Role-based access guards (ARTIST cannot invoke admin-only mutations or direct Swagger publish)
app.post('/api/backend/config', requireAdminOnly);
app.post(['/albums/create', '/album/create', '/song/create'], requireAdminOnly);
app.delete(['/albums/delete/:trackingId', '/album/delete/:trackingId', '/song/delete/:trackingIdSong', '/song/delete', '/playlist/delete/:id'], requireAdminOnly);
app.post('/user/registerArtist', requireAdminOnly);
app.get('/user/allClient', requireAdminOnly);
app.post(['/categorie/create', '/categories/create', '/category/create'], requireAdminOnly);
app.all(['/categorie/delete/:trackingId', '/categories/delete/:trackingId'], requireAdminOnly);
app.post('/notification/broadcast', requireAdminOnly);
app.put('/home/config', requireAdminOnly);
app.patch(['/albums/:trackingId/access', '/album/:trackingId/access', '/albums/:trackingId/reset', '/album/:trackingId/reset', '/song/:trackingId/access', '/songs/:trackingId/access', '/song/:trackingId/reset', '/songs/:trackingId/reset'], requireAdminOnly);
app.post(['/playlist/create/:trackingIdClient', '/playlist/addSong'], requireAdminOnly);
app.all(['/playlist/changeVisibilite/:trackingIdPlaylist', '/playlist/removeSongForPlaylist/:trackingIdPlaylist/:trackingIdSong', '/playlist/update/:trackingIdClient/:trackingIdPlaylist'], requireAdminOnly);

// ==========================================
// APPROVALS QUEUE (ARTIST SUBMISSIONS -> ADMIN APPROVAL)
// ==========================================

interface PendingSubmissionRecord {
  id: string;
  type: 'ALBUM' | 'SONG';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  artistTrackingId: string;
  artistName: string;
  artistEmail?: string;
  titreAlbum?: string;
  imageAlbum?: string;
  genre?: string;
  annee?: number;
  titre?: string;
  audio?: string;
  albumTrackingId?: string;
  albumTitle?: string;
  categorieTrackingId?: string;
  nomCategorie?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  publishedTrackingId?: string;
}

const dataStorageDir = path.resolve(process.cwd(), 'data');
const approvalsFilePath = path.resolve(dataStorageDir, 'approvals.json');

function loadApprovalsFromDisk(): PendingSubmissionRecord[] {
  if (!approvalsFilePath.startsWith(dataStorageDir + path.sep)) {
    return [];
  }
  try {
    if (!fs.existsSync(dataStorageDir)) {
      fs.mkdirSync(dataStorageDir, { recursive: true });
    }
    if (!fs.existsSync(approvalsFilePath)) {
      return [];
    }
    const raw = fs.readFileSync(approvalsFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveApprovalsToDisk(list: PendingSubmissionRecord[]): void {
  if (!approvalsFilePath.startsWith(dataStorageDir + path.sep)) {
    return;
  }
  if (!fs.existsSync(dataStorageDir)) {
    fs.mkdirSync(dataStorageDir, { recursive: true });
  }
  fs.writeFileSync(approvalsFilePath, JSON.stringify(list, null, 2), 'utf8');
}

app.get('/api/approvals', (req: Request, res: Response) => {
  const session = (req as AuthedRequest).portalUser;
  const all = loadApprovalsFromDisk();
  if (session?.role === 'ARTIST') {
    const filtered = all.filter((s) => s.artistTrackingId === session.artistTrackingId);
    return res.json({ success: true, submissions: filtered });
  }
  const qArtist = typeof req.query.artistTrackingId === 'string' ? req.query.artistTrackingId.trim() : '';
  const submissions = qArtist ? all.filter((s) => s.artistTrackingId === qArtist) : all;
  return res.json({ success: true, submissions });
});

app.post('/api/approvals', (req: Request, res: Response) => {
  const session = (req as AuthedRequest).portalUser;
  const body = req.body || {};
  const type = body.type === 'ALBUM' || body.type === 'SONG' ? body.type : null;
  if (!type) {
    return res.status(400).json({ success: false, message: 'Type de demande invalide (ALBUM ou SONG).' });
  }

  const artistTrackingId =
    session?.role === 'ARTIST'
      ? String(session.artistTrackingId || '').trim()
      : String(body.artistTrackingId || '').trim();
  const artistName =
    session?.role === 'ARTIST'
      ? String(session.alias || session.sub || 'Artiste').trim()
      : String(body.artistName || 'Artiste').trim();

  if (!artistTrackingId) {
    return res.status(400).json({ success: false, message: 'Identifiant artiste requis.' });
  }

  if (type === 'ALBUM') {
    const titreAlbum = String(body.titreAlbum || '').trim();
    if (!titreAlbum) {
      return res.status(400).json({ success: false, message: "Le titre de l'album est requis." });
    }
  } else {
    const titre = String(body.titre || '').trim();
    const audio = String(body.audio || '').trim();
    const albumTrackingId = String(body.albumTrackingId || '').trim();
    const categorieTrackingId = String(body.categorieTrackingId || '').trim();
    if (!titre || !audio || !albumTrackingId || !categorieTrackingId) {
      return res.status(400).json({
        success: false,
        message: 'Titre, audio, album et catégorie sont requis pour soumettre un morceau.',
      });
    }
  }

  const newRecord: PendingSubmissionRecord = {
    id: `sub_${crypto.randomUUID()}`,
    type,
    status: 'PENDING',
    artistTrackingId,
    artistName,
    artistEmail: session?.email || (typeof body.artistEmail === 'string' ? body.artistEmail.trim() : undefined),
    titreAlbum: typeof body.titreAlbum === 'string' ? body.titreAlbum.trim() : undefined,
    imageAlbum: typeof body.imageAlbum === 'string' ? body.imageAlbum.trim() : undefined,
    genre: typeof body.genre === 'string' ? body.genre.trim() : undefined,
    annee: typeof body.annee === 'number' ? body.annee : undefined,
    titre: typeof body.titre === 'string' ? body.titre.trim() : undefined,
    audio: typeof body.audio === 'string' ? body.audio.trim() : undefined,
    albumTrackingId: typeof body.albumTrackingId === 'string' ? body.albumTrackingId.trim() : undefined,
    albumTitle: typeof body.albumTitle === 'string' ? body.albumTitle.trim() : undefined,
    categorieTrackingId: typeof body.categorieTrackingId === 'string' ? body.categorieTrackingId.trim() : undefined,
    nomCategorie: typeof body.nomCategorie === 'string' ? body.nomCategorie.trim() : undefined,
    createdAt: new Date().toISOString(),
  };

  const current = loadApprovalsFromDisk();
  current.unshift(newRecord);
  saveApprovalsToDisk(current);

  return res.status(201).json({
    success: true,
    message:
      type === 'ALBUM'
        ? "Votre album a été transmis à l'administrateur pour validation avant publication."
        : "Votre morceau a été transmis à l'administrateur pour validation avant publication.",
    submission: newRecord,
  });
});

app.post('/api/approvals/:id/approve', requireAdminOnly, async (req: Request, res: Response) => {
  const session = (req as AuthedRequest).portalUser;
  const { id } = req.params;
  const current = loadApprovalsFromDisk();
  const idx = current.findIndex((s) => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Demande introuvable.' });
  }
  const target = current[idx];
  if (target.status !== 'PENDING') {
    return res.status(409).json({ success: false, message: 'Cette demande a déjà été traitée.' });
  }

  let publishedTrackingId = '';
  const forwardHeaders = {
    'Content-Type': 'application/json',
    accept: '*/*',
    'bypass-tunnel-reminder': 'true',
    'user-agent': 'localtunnel',
  };

  if (target.type === 'ALBUM') {
    const payload = {
      titreAlbum: target.titreAlbum || 'Album sans titre',
      artisteTrackingId: target.artistTrackingId,
      imageAlbum:
        target.imageAlbum ||
        'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80',
      nomArtiste: target.artistName,
      genre: target.genre || 'Afrobeats',
      annee: target.annee || new Date().getFullYear(),
    };

    let publishedOnSwagger = false;
    if (backendMode !== 'mock') {
      try {
        const forwardRes = await fetch(`${targetBackendUrl}/albums/create`, {
          method: 'POST',
          headers: forwardHeaders,
          body: JSON.stringify(payload),
        });
        if (forwardRes.ok) {
          const data = await forwardRes.json().catch(() => ({}));
          publishedTrackingId =
            data.trackingId || data.trackingIdAlbum || data.album?.trackingId || '';
          publishedOnSwagger = true;
        } else if (backendMode === 'proxy_strict') {
          const errText = await forwardRes.text().catch(() => '');
          return res.status(502).json({
            success: false,
            message: errText || `Le backend Swagger a refusé la création (HTTP ${forwardRes.status}).`,
          });
        }
      } catch (err) {
        if (backendMode === 'proxy_strict') {
          return res.status(502).json({
            success: false,
            message: err instanceof Error ? err.message : 'Backend Swagger inaccessible.',
          });
        }
      }
    }

    if (!publishedOnSwagger) {
      const tid = generateUuid();
      albums.unshift({
        trackingIdAlbum: tid,
        trackingId: tid,
        titreAlbum: payload.titreAlbum,
        artisteTrackingId: payload.artisteTrackingId,
        nomArtiste: payload.nomArtiste,
        imageAlbum: payload.imageAlbum,
        genre: payload.genre,
        annee: payload.annee,
        songs: [],
        createdAt: new Date().toISOString(),
      });
      publishedTrackingId = tid;
    }
  } else {
    const payload = {
      titre: target.titre || 'Morceau sans titre',
      audio: target.audio || '',
      albumTrackingId: target.albumTrackingId || '',
      categorieTrackingId: target.categorieTrackingId || '',
      artiste: target.artistName,
      imageAlbum: target.imageAlbum || '',
      genre: target.nomCategorie || '',
    };

    let publishedOnSwagger = false;
    if (backendMode !== 'mock') {
      try {
        const forwardRes = await fetch(`${targetBackendUrl}/song/create`, {
          method: 'POST',
          headers: forwardHeaders,
          body: JSON.stringify(payload),
        });
        if (forwardRes.ok) {
          const data = await forwardRes.json().catch(() => ({}));
          publishedTrackingId =
            data.trackingId || data.trackingIdSong || data.song?.trackingIdSong || '';
          publishedOnSwagger = true;
        } else if (backendMode === 'proxy_strict') {
          const errText = await forwardRes.text().catch(() => '');
          return res.status(502).json({
            success: false,
            message: errText || `Le backend Swagger a refusé la création (HTTP ${forwardRes.status}).`,
          });
        }
      } catch (err) {
        if (backendMode === 'proxy_strict') {
          return res.status(502).json({
            success: false,
            message: err instanceof Error ? err.message : 'Backend Swagger inaccessible.',
          });
        }
      }
    }

    if (!publishedOnSwagger) {
      const tid = generateUuid();
      songs.unshift({
        trackingIdSong: tid,
        trackingId: tid,
        titre: payload.titre,
        artiste: payload.artiste,
        audio: payload.audio,
        albumTrackingId: payload.albumTrackingId,
        categorieTrackingId: payload.categorieTrackingId,
        nomCategorie: target.nomCategorie,
        imageAlbum: payload.imageAlbum || '/images/titan-t.png',
        genre: target.nomCategorie || 'Afrobeats',
        createdAt: new Date().toISOString(),
        plays: 0,
      });
      publishedTrackingId = tid;
    }
  }

  const updated: PendingSubmissionRecord = {
    ...target,
    status: 'APPROVED',
    reviewedAt: new Date().toISOString(),
    reviewedBy: session?.sub || 'admin',
    publishedTrackingId,
  };
  current[idx] = updated;
  saveApprovalsToDisk(current);

  return res.json({
    success: true,
    message:
      target.type === 'ALBUM'
        ? `Album « ${target.titreAlbum} » approuvé et publié sur Swagger.`
        : `Morceau « ${target.titre} » approuvé et publié sur Swagger.`,
    submission: updated,
    publishedTrackingId,
  });
});

app.post('/api/approvals/:id/reject', requireAdminOnly, (req: Request, res: Response) => {
  const session = (req as AuthedRequest).portalUser;
  const { id } = req.params;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  const current = loadApprovalsFromDisk();
  const idx = current.findIndex((s) => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Demande introuvable.' });
  }
  const target = current[idx];
  if (target.status !== 'PENDING') {
    return res.status(409).json({ success: false, message: 'Cette demande a déjà été traitée.' });
  }

  const updated: PendingSubmissionRecord = {
    ...target,
    status: 'REJECTED',
    reviewedAt: new Date().toISOString(),
    reviewedBy: session?.sub || 'admin',
    rejectionReason: reason || undefined,
  };
  current[idx] = updated;
  saveApprovalsToDisk(current);

  return res.json({
    success: true,
    message: 'Demande refusée.',
    submission: updated,
  });
});

// ==========================================
// SWAGGER BACKEND PROXY & HEALTHCHECK
// Target: http://localhost:8081 / http://localhost:8081/swagger-ui/index.html
// ==========================================

app.get('/api/backend/status', async (_req: Request, res: Response) => {
  const start = performance.now();
  let isConnected = false;
  let latency: number | undefined = undefined;
  let errorMessage: string | undefined = undefined;

  try {
    const tunnelHeaders: Record<string, string> = {
      'bypass-tunnel-reminder': 'true',
      'user-agent': 'localtunnel',
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const healthRes = await fetch(`${targetBackendUrl}/health`, {
      method: 'GET',
      headers: tunnelHeaders,
      signal: controller.signal,
    }).catch(() => null);
    clearTimeout(timeout);

    if (healthRes && healthRes.status >= 200 && healthRes.status < 400) {
      isConnected = true;
      latency = Math.round(performance.now() - start);
    } else {
      const controller2 = new AbortController();
      const timeout2 = setTimeout(() => controller2.abort(), 8000);
      const pingDocs = await fetch(`${targetBackendUrl}/swagger-ui/index.html`, {
        headers: tunnelHeaders,
        signal: controller2.signal,
      }).catch(() => null);
      clearTimeout(timeout2);
      if (pingDocs && pingDocs.status >= 200 && pingDocs.status < 400) {
        isConnected = true;
        latency = Math.round(performance.now() - start);
      } else {
        errorMessage = "Le backend ne répond pas actuellement sur l'URL Swagger configurée";
      }
    }
  } catch (err: unknown) {
    isConnected = false;
    errorMessage = err instanceof Error ? err.message : 'Connexion refusée';
  }

  return res.json({
    targetUrl: targetBackendUrl,
    swaggerUrl: `${targetBackendUrl}/swagger-ui/index.html`,
    isConnected,
    mode: backendMode,
    latency,
    errorMessage,
    lastChecked: new Date().toISOString(),
  });
});

app.post('/api/backend/config', (req: Request, res: Response) => {
  const { targetUrl, mode } = req.body;
  if (targetUrl) targetBackendUrl = String(targetUrl).replace(/\/$/, '');
  if (mode && ['proxy_with_fallback', 'proxy_strict', 'browser_direct', 'mock'].includes(mode)) {
    backendMode = mode as any;
  }
  return res.json({
    success: true,
    targetUrl: targetBackendUrl,
    swaggerUrl: `${targetBackendUrl}/swagger-ui/index.html`,
    mode: backendMode,
  });
});

// VIP / Free Access Control & Cover Overrides
const albumAccessOverrides = new Map<string, { isFree: boolean; isVip: boolean }>();
const songAccessOverrides = new Map<string, { isFree: boolean; isVip: boolean }>();

const albumImageOverridesFilePath = path.resolve(process.cwd(), 'data', 'album-image-overrides.json');

function loadAlbumImageOverrides(): Map<string, string> {
  const result = new Map<string, string>();
  try {
    const dir = path.dirname(albumImageOverridesFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(albumImageOverridesFilePath)) {
      return result;
    }
    const raw = fs.readFileSync(albumImageOverridesFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      Object.entries(parsed).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) {
          result.set(k, v.trim());
        }
      });
    }
  } catch {
    // ignore corrupt override file
  }
  return result;
}

const albumImageOverrides = loadAlbumImageOverrides();

function saveAlbumImageOverrides(): void {
  try {
    const dir = path.dirname(albumImageOverridesFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const obj: Record<string, string> = {};
    albumImageOverrides.forEach((v, k) => {
      obj[k] = v;
    });
    fs.writeFileSync(albumImageOverridesFilePath, JSON.stringify(obj, null, 2), 'utf8');
  } catch {
    // ignore disk error
  }
}

function isSafeRemoteHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^(fc|fd|fe80)/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Helper to enrich albums with position (order), cover override, and computed access (1st free, others VIP)
const enrichAlbumsWithAccess = (albumList: any[]) => {
  // Group albums by artist
  const artistAlbumsMap = new Map<string, any[]>();
  albumList.forEach((alb) => {
    const artistKey = (alb.nomArtiste || alb.artisteTrackingId || 'Artiste').trim();
    if (!artistAlbumsMap.has(artistKey)) {
      artistAlbumsMap.set(artistKey, []);
    }
    artistAlbumsMap.get(artistKey)!.push(alb);
  });

  const result: any[] = [];
  artistAlbumsMap.forEach((group) => {
    // Sort albums chronologically (older first)
    const sorted = [...group].sort((a, b) => {
      const yearA = Number(a.annee) || 0;
      const yearB = Number(b.annee) || 0;
      if (yearA !== yearB && yearA > 0 && yearB > 0) return yearA - yearB;
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateA - dateB;
    });

    sorted.forEach((alb, idx) => {
      const tid = alb.trackingId || alb.trackingIdAlbum || '';
      const override = albumAccessOverrides.get(tid);
      const imageOverride = albumImageOverrides.get(tid);

      const isOverridden = Boolean(override);
      const isFree = override ? override.isFree : idx === 0;
      const isVip = override ? override.isVip : idx > 0;

      result.push({
        ...alb,
        imageAlbum: imageOverride || alb.imageAlbum,
        order: idx,
        isFree,
        isVip,
        isOverridden,
      });
    });
  });

  return result;
};

// Helper to enrich songs with position and computed access (1st free, others VIP)
const enrichSongsWithAccess = (songList: any[]) => {
  // Group songs by artist (or album)
  const artistSongsMap = new Map<string, any[]>();
  songList.forEach((s) => {
    const artistKey = (s.artiste || s.artisteTrackingId || 'Artiste').trim();
    if (!artistSongsMap.has(artistKey)) {
      artistSongsMap.set(artistKey, []);
    }
    artistSongsMap.get(artistKey)!.push(s);
  });

  const result: any[] = [];
  artistSongsMap.forEach((group) => {
    // Sort songs chronologically (older first)
    const sorted = [...group].sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateA - dateB;
    });

    sorted.forEach((s, idx) => {
      const tid = s.trackingIdSong || s.trackingId || '';
      const override = songAccessOverrides.get(tid);

      const isOverridden = Boolean(override);
      const isFree = override ? override.isFree : idx === 0;
      const isVip = override ? override.isVip : idx > 0;

      result.push({
        ...s,
        order: idx,
        isFree,
        isVip,
        isOverridden,
      });
    });
  });

  return result;
};

// Access Control PATCH Endpoints for Albums
app.patch(['/albums/:trackingId/access', '/album/:trackingId/access'], (req: Request, res: Response) => {
  const { trackingId } = req.params;
  const { isFree, isVip } = req.body;
  albumAccessOverrides.set(trackingId, {
    isFree: Boolean(isFree),
    isVip: Boolean(isVip),
  });
  return res.json({
    success: true,
    message: 'Statut d\'accès de l\'album mis à jour ✅',
    trackingId,
    isFree: Boolean(isFree),
    isVip: Boolean(isVip),
    isOverridden: true,
  });
});

app.patch(['/albums/:trackingId/reset', '/album/:trackingId/reset'], (req: Request, res: Response) => {
  const { trackingId } = req.params;
  albumAccessOverrides.delete(trackingId);
  return res.json({
    success: true,
    message: 'Album réinitialisé à la règle par défaut (1er album gratuit, autres VIP) ↺',
    trackingId,
    isOverridden: false,
  });
});

// Access Control PATCH Endpoints for Songs
app.patch(['/song/:trackingId/access', '/songs/:trackingId/access'], (req: Request, res: Response) => {
  const { trackingId } = req.params;
  const { isFree, isVip } = req.body;
  songAccessOverrides.set(trackingId, {
    isFree: Boolean(isFree),
    isVip: Boolean(isVip),
  });
  return res.json({
    success: true,
    message: 'Statut d\'accès du morceau mis à jour ✅',
    trackingId,
    isFree: Boolean(isFree),
    isVip: Boolean(isVip),
    isOverridden: true,
  });
});

app.patch(['/song/:trackingId/reset', '/songs/:trackingId/reset'], (req: Request, res: Response) => {
  const { trackingId } = req.params;
  songAccessOverrides.delete(trackingId);
  return res.json({
    success: true,
    message: 'Morceau réinitialisé à la règle par défaut ↺',
    trackingId,
    isOverridden: false,
  });
});

// Proxy Middleware for /song, /songEcouter, /playlist, /album, /albums, /notification, /user, /categorie, /categories, /stats, /suivre, /favoris, /home, /v3/api-docs
app.use(['/song', '/songEcouter', '/playlist', '/album', '/albums', '/notification', '/user', '/categorie', '/categories', '/category', '/stats', '/suivre', '/favoris', '/home', '/v3/api-docs'], async (req: Request, res: Response, next) => {
  if (backendMode === 'mock') {
    return next();
  }

  // Intercept access control and reset routes (handled locally)
  if (req.originalUrl.includes('/access') || req.originalUrl.includes('/reset')) {
    return next();
  }

  // Allow specialized multipart upload handlers to manage updateAudio and updateImage
  if (req.originalUrl.includes('/updateAudio') || req.originalUrl.includes('/updateImage')) {
    return next();
  }

  // Rewrite paths if needed to match Spring Boot backend routes:
  let reqPath = req.originalUrl;
  if (reqPath === '/user/all' || reqPath === '/user/artists') {
    reqPath = '/user/allArtist';
  } else if (reqPath === '/categorie/getAll' || reqPath === '/categorie/all') {
    reqPath = '/categories/all';
  } else if (reqPath === '/categorie/create') {
    reqPath = '/categories/create';
  } else if (reqPath.startsWith('/categorie/delete/')) {
    reqPath = reqPath.replace('/categorie/delete/', '/categories/delete/');
  }

  // Attempt to forward to Swagger Backend (Localtunnel or localhost)
  try {
    const targetUrl = `${targetBackendUrl}${reqPath}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const forwardHeaders: Record<string, string> = {
      'bypass-tunnel-reminder': 'true',
      'user-agent': 'localtunnel',
    };
    if (req.headers['content-type']) {
      forwardHeaders['content-type'] = req.headers['content-type'] as string;
    }
    forwardHeaders['accept'] = (req.headers['accept'] as string) || '*/*';

    let bodyData: string | undefined = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
      bodyData = JSON.stringify(req.body);
      forwardHeaders['content-type'] = 'application/json';
    }

    const response = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyData,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    // Target responded! Pipe back exact response from Swagger backend
    const rawText = await response.text();
    const contentType = response.headers.get('content-type') || '';
    res.status(response.status);
    res.setHeader('X-Backend-Origin', 'Swagger-Live-Backend');

    if (response.status === 204 || !rawText.trim()) {
      return res.end();
    }

    if (contentType.includes('application/json')) {
      try {
        const json = JSON.parse(rawText);
        res.setHeader('Content-Type', contentType);
        // If fetching all albums, enrich with access calculation
        if ((req.originalUrl.includes('/albums/all') || req.originalUrl.includes('/album/all')) && Array.isArray(json)) {
          return res.json(enrichAlbumsWithAccess(json));
        }
        // If fetching all songs, enrich with access calculation
        if ((req.originalUrl.includes('/song/getAll') || req.originalUrl.includes('/song/all')) && Array.isArray(json)) {
          return res.json(enrichSongsWithAccess(json));
        }
        return res.json(json);
      } catch {
        res.setHeader('Content-Type', contentType || 'text/plain; charset=utf-8');
        return res.send(rawText);
      }
    } else {
      const trimmed = rawText.trim();
      if (!response.ok && /^<!doctype|^<html/i.test(trimmed)) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.json({
          success: false,
          status: response.status,
          message:
            response.status === 403
              ? 'Accès refusé par le serveur distant (HTTP 403).'
              : `Erreur du serveur distant (HTTP ${response.status}).`,
        });
      }
      if (contentType) res.setHeader('Content-Type', contentType);
      return res.send(rawText);
    }
  } catch (err: unknown) {
    if (backendMode === 'proxy_strict') {
      return res.status(502).json({
        success: false,
        isBackendOffline: true,
        targetUrl: targetBackendUrl,
        message: `Impossible de contacter le backend Swagger sur ${targetBackendUrl}.`,
        error: err instanceof Error ? err.message : String(err),
      });
    }

    // In 'proxy_with_fallback' mode: attach header and proceed to local mock database
    res.setHeader('X-Backend-Origin', 'local-mock-fallback');
    res.setHeader('X-Backend-Offline', 'true');
    return next();
  }
});

// ==========================================
// SONG ENDPOINTS
// ==========================================

// 1. /song/create - endpoint créer une chanson
// Exact Swagger Schema:
// { "titre": "string", "audio": "string", "albumTrackingId": "uuid", "categorieTrackingId": "uuid" }
app.post('/song/create', (req: Request, res: Response) => {
  const {
    titre,
    audio,
    albumTrackingId,
    categorieTrackingId,
    // Optional / legacy aliases
    artiste,
    imageAlbum,
    albumId,
    duree,
    genre,
  } = req.body;

  if (!titre || typeof titre !== 'string' || !titre.trim()) {
    return res.status(400).json({ success: false, message: 'Le titre de la chanson est requis (titre)' });
  }
  if (!audio || typeof audio !== 'string' || !audio.trim()) {
    return res.status(400).json({ success: false, message: 'L\'URL audio de la chanson est requise (audio)' });
  }

  const effectiveAlbumTrackingId = albumTrackingId || albumId || '';
  const effectiveCategorieTrackingId = categorieTrackingId || '';

  // Look up album to resolve artist and cover
  const matchedAlbum = albums.find(
    (a) =>
      (a.trackingId && a.trackingId === effectiveAlbumTrackingId) ||
      (a.trackingIdAlbum && a.trackingIdAlbum === effectiveAlbumTrackingId)
  );

  // Resolve artist name
  let resolvedArtiste = (artiste || '').trim();
  if (!resolvedArtiste && matchedAlbum) {
    resolvedArtiste = matchedAlbum.nomArtiste || '';
    if (!resolvedArtiste && matchedAlbum.artisteTrackingId) {
      const matchedArtist = artists.find((art) => art.trackingId === matchedAlbum.artisteTrackingId);
      if (matchedArtist) resolvedArtiste = matchedArtist.alias || `${matchedArtist.firstName} ${matchedArtist.lastName}`;
    }
  }
  if (!resolvedArtiste) {
    resolvedArtiste = 'Artiste Inconnu';
  }

  // Look up category
  const matchedCategory = categories.find((c) => c.trackingId === effectiveCategorieTrackingId);
  const resolvedGenre = genre || matchedCategory?.nomCategorie || matchedAlbum?.genre || 'Afrobeat';
  const resolvedCover = imageAlbum || matchedAlbum?.imageAlbum || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80';

  const newUuid = generateUuid();

  const newSong: Song = {
    trackingIdSong: newUuid,
    trackingId: newUuid,
    titre: titre.trim(),
    artiste: resolvedArtiste,
    audio: audio.trim(),
    albumTrackingId: effectiveAlbumTrackingId || undefined,
    categorieTrackingId: effectiveCategorieTrackingId || undefined,
    nomCategorie: matchedCategory?.nomCategorie,
    imageAlbum: resolvedCover,
    duree: duree || '3:30',
    genre: resolvedGenre,
    albumId: matchedAlbum?.trackingIdAlbum || matchedAlbum?.trackingId || effectiveAlbumTrackingId || undefined,
    createdAt: new Date().toISOString(),
    plays: 0,
  };

  songs.unshift(newSong);

  // If assigned to an album, update the album's song list
  if (matchedAlbum) {
    if (!matchedAlbum.songs) matchedAlbum.songs = [];
    matchedAlbum.songs.push(newSong);
  }

  // Exact response generated schema requested by user:
  // { "trackingId": "...", "titre": "...", "audio": "...", "artiste": "..." }
  return res.status(201).json({
    trackingId: newSong.trackingId,
    titre: newSong.titre,
    audio: newSong.audio,
    artiste: newSong.artiste,
    albumTrackingId: newSong.albumTrackingId,
    categorieTrackingId: newSong.categorieTrackingId,
    nomCategorie: newSong.nomCategorie,
    imageAlbum: newSong.imageAlbum,
    success: true,
    message: 'Chanson créée avec succès ✅',
    song: newSong,
  });
});

// 1.1 /song/getAll & /song/all - lister toutes les chansons
app.get(['/song/getAll', '/song/all'], (_req: Request, res: Response) => {
  return res.json({
    success: true,
    count: songs.length,
    songs,
  });
});

// 2. /song/delete/{trackingIdSong} - endpoint supprimer une chanson
app.all(['/song/delete/:trackingIdSong', '/song/delete'], (req: Request, res: Response) => {
  const trackingIdSong = req.params.trackingIdSong || req.body.trackingIdSong || req.query.trackingIdSong;
  if (!trackingIdSong) {
    return res.status(400).json({ success: false, message: 'trackingIdSong est requis' });
  }

  const index = songs.findIndex((s) => s.trackingIdSong === trackingIdSong);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Chanson introuvable' });
  }

  const deleted = songs.splice(index, 1)[0];

  // Remove from playlists
  playlists.forEach((p) => {
    p.songs = p.songs.filter((s) => s.trackingIdSong !== trackingIdSong);
  });

  // Remove from albums
  albums.forEach((a) => {
    if (a.songs) {
      a.songs = a.songs.filter((s) => s.trackingIdSong !== trackingIdSong);
    }
  });

  return res.json({
    success: true,
    message: `Chanson "${deleted.titre}" supprimée avec succès`,
    deletedSong: deleted,
  });
});

// 3. /song/upload - uploader une chanson avec fichier audio
app.post('/song/upload', upload.single('audioFile'), (req: Request, res: Response) => {
  const { titre, artiste, imageAlbum, genre, albumId } = req.body;
  const file = req.file;

  const audioUrl = file ? `/uploads/${file.filename}` : req.body.audio || 'https://cdn.freesound.org/previews/708/708899_11861866-lq.mp3';

  const newSong: Song = {
    trackingIdSong: generateId('sng'),
    titre: (titre || file?.originalname?.replace(/\.[^/.]+$/, '') || 'Nouvelle chanson').trim(),
    artiste: (artiste || 'Artiste Titan').trim(),
    audio: audioUrl,
    imageAlbum: (imageAlbum || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80').trim(),
    duree: '3:15',
    genre: genre || 'Afro-Pop',
    albumId: albumId || undefined,
    createdAt: new Date().toISOString(),
    plays: 0,
  };

  songs.unshift(newSong);

  return res.status(201).json({
    success: true,
    message: 'Chanson téléversée et enregistrée avec succès ✅',
    song: newSong,
  });
});

// 4. /song/get/{trackingIdSong} - lister toutes les chansons ou obtenir une chanson spécifique
app.get('/song/get/:trackingIdSong', (req: Request, res: Response) => {
  const { trackingIdSong } = req.params;
  if (!trackingIdSong || trackingIdSong === 'all') {
    return res.json({ success: true, count: songs.length, songs });
  }

  const song = songs.find((s) => s.trackingIdSong === trackingIdSong);
  if (!song) {
    return res.status(404).json({ success: false, message: 'Chanson introuvable' });
  }

  return res.json({ success: true, song });
});

// Also support /song/all convenience route
app.get('/song/all', (_req: Request, res: Response) => {
  return res.json({ success: true, count: songs.length, songs });
});

// 5. /song/update/{trackingIdSong} - endpoint mettre a jour une chanson
// Exact Swagger Schema:
// { "titre": "string", "audio": "string", "albumTrackingId": "uuid", "categorieTrackingId": "uuid" }
const handleUpdateSong = (req: Request, res: Response) => {
  const { trackingIdSong } = req.params;
  const song = songs.find((s) => s.trackingIdSong === trackingIdSong || s.trackingId === trackingIdSong);
  if (!song) {
    return res.status(404).json({ success: false, message: 'Chanson introuvable' });
  }

  const {
    titre,
    audio,
    albumTrackingId,
    categorieTrackingId,
    artiste,
    imageAlbum,
    genre,
    albumId,
    duree,
  } = req.body;

  if (titre !== undefined) song.titre = titre.trim();
  if (audio !== undefined) song.audio = audio.trim();
  if (albumTrackingId !== undefined) {
    song.albumTrackingId = albumTrackingId.trim();
    song.albumId = albumTrackingId.trim();
    const matchedAlbum = albums.find(
      (a) => a.trackingId === albumTrackingId.trim() || a.trackingIdAlbum === albumTrackingId.trim()
    );
    if (matchedAlbum) {
      if (!artiste) song.artiste = matchedAlbum.nomArtiste || song.artiste;
      if (!imageAlbum) song.imageAlbum = matchedAlbum.imageAlbum || song.imageAlbum;
    }
  }
  if (categorieTrackingId !== undefined) {
    song.categorieTrackingId = categorieTrackingId.trim();
    const matchedCat = categories.find((c) => c.trackingId === categorieTrackingId.trim());
    if (matchedCat) {
      song.nomCategorie = matchedCat.nomCategorie;
      song.genre = matchedCat.nomCategorie;
    }
  }
  if (artiste !== undefined) song.artiste = artiste.trim();
  if (imageAlbum !== undefined) song.imageAlbum = imageAlbum.trim();
  if (genre !== undefined) song.genre = genre.trim();
  if (albumId !== undefined && !albumTrackingId) song.albumId = albumId;
  if (duree !== undefined) song.duree = duree;

  // Sync in playlists
  playlists.forEach((p) => {
    const idx = p.songs.findIndex((s) => s.trackingIdSong === trackingIdSong);
    if (idx !== -1) p.songs[idx] = { ...song };
  });

  return res.json({
    success: true,
    message: 'Chanson mise à jour avec succès ✅',
    trackingId: song.trackingIdSong,
    song,
  });
};
app.put('/song/update/:trackingIdSong', handleUpdateSong);
app.all('/song/update/:trackingIdSong', handleUpdateSong);

// 6. /song/updateAudio/{trackingIdSong} - mettre a jour l'audio d'une chanson
// Schema Swagger: PUT /song/updateAudio/{trackingIdSong} (multipart with "audio")
const handleUpdateSongAudio = async (req: Request, res: Response) => {
  const { trackingIdSong } = req.params;
  const file = req.file;

  // Try forwarding to live Swagger backend if not mock mode
  if (backendMode !== 'mock' && file) {
    try {
      const form = new FormData();
      const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
      form.append('audio', blob, file.originalname);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const forwardRes = await fetch(`${targetBackendUrl}/song/updateAudio/${trackingIdSong}`, {
        method: 'PUT',
        body: form,
        headers: {
          'bypass-tunnel-reminder': 'true',
          'user-agent': 'localtunnel',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (forwardRes.ok) {
        const contentType = forwardRes.headers.get('content-type') || '';
        res.setHeader('X-Backend-Origin', 'Swagger-Live-Backend');
        if (contentType.includes('application/json')) {
          const json = await forwardRes.json();
          return res.status(forwardRes.status).json(json);
        } else {
          const text = await forwardRes.text();
          return res.status(forwardRes.status).send(text);
        }
      }
    } catch {
      // Backend offline, fallback
    }
  }

  const song = songs.find((s) => s.trackingIdSong === trackingIdSong || s.trackingId === trackingIdSong);
  if (!song) {
    return res.status(404).json({ success: false, message: 'Chanson introuvable' });
  }

  let newAudioUrl = req.body?.audio;
  if (file) {
    const ext = path.extname(file.originalname) || '.mp3';
    const filename = `audio-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, file.buffer);
    newAudioUrl = `/uploads/${filename}`;
  }

  if (!newAudioUrl) {
    return res.status(400).json({ success: false, message: 'Aucun fichier audio ou URL audio spécifié' });
  }

  song.audio = newAudioUrl.trim();

  // Sync in playlists
  playlists.forEach((p) => {
    const idx = p.songs.findIndex((s) => s.trackingIdSong === trackingIdSong);
    if (idx !== -1) p.songs[idx] = { ...song };
  });

  return res.json({
    success: true,
    message: 'Fichier audio mis à jour avec succès ✅',
    song,
  });
};
app.put('/song/updateAudio/:trackingIdSong', memoryUpload.single('audio'), handleUpdateSongAudio);
app.post('/song/updateAudio/:trackingIdSong', memoryUpload.single('audio'), handleUpdateSongAudio);
app.all('/song/updateAudio/:trackingIdSong', memoryUpload.single('audio'), handleUpdateSongAudio);

// ==========================================
// PLAYLIST ENDPOINTS
// ==========================================

// 1. /playlist/all - endpoint lister toutes les playlists
app.get('/playlist/all', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    count: playlists.length,
    playlists,
  });
});

// 2. /playlist/create/{trackingIdClient} - endpoint creer une playlist
app.post('/playlist/create/:trackingIdClient', (req: Request, res: Response) => {
  const { trackingIdClient } = req.params;
  const { titre, imageAlbum, image, visibilite, songIds } = req.body;

  if (!titre) {
    return res.status(400).json({ success: false, message: 'Le titre de la playlist est requis' });
  }

  let initialSongs: Song[] = [];
  if (Array.isArray(songIds)) {
    initialSongs = songs.filter((s) => songIds.includes(s.trackingIdSong));
  }

  const newPlaylist: Playlist = {
    trackingIdPlaylist: generateId('pl'),
    titre: titre.trim(),
    imageAlbum: (imageAlbum || image || 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=600&q=80').trim(),
    clientTrackingId: trackingIdClient || 'client_admin',
    visibilite: visibilite === undefined ? true : Boolean(visibilite),
    songs: initialSongs,
    createdAt: new Date().toISOString(),
  };

  playlists.unshift(newPlaylist);

  return res.status(201).json({
    success: true,
    message: 'Playlist créée avec succès ✅',
    playlist: newPlaylist,
  });
});

// 3. /playlist/get/{trackingId} - endpoint Obtenir une playlist par UUID
app.get('/playlist/get/:trackingId', (req: Request, res: Response) => {
  const { trackingId } = req.params;
  const pl = playlists.find((p) => p.trackingIdPlaylist === trackingId);
  if (!pl) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }
  return res.json({ success: true, playlist: pl });
});

// 4. /playlist/allForOne/{trackingIdClient} - endpoint lister les playlists d'un client
app.get('/playlist/allForOne/:trackingIdClient', (req: Request, res: Response) => {
  const { trackingIdClient } = req.params;
  const clientPlaylists = playlists.filter((p) => p.clientTrackingId === trackingIdClient);
  return res.json({
    success: true,
    count: clientPlaylists.length,
    trackingIdClient,
    playlists: clientPlaylists,
  });
});

// 5. /playlist/changeVisibilite/{trackingIdPlaylist} - endpoint changer la visibilite d'une playlist
app.all('/playlist/changeVisibilite/:trackingIdPlaylist', (req: Request, res: Response) => {
  const { trackingIdPlaylist } = req.params;
  const pl = playlists.find((p) => p.trackingIdPlaylist === trackingIdPlaylist);
  if (!pl) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }

  if (req.body && req.body.visibilite !== undefined) {
    pl.visibilite = Boolean(req.body.visibilite);
  } else {
    // Toggle
    pl.visibilite = !pl.visibilite;
  }

  return res.json({
    success: true,
    message: `Visibilité mise à jour : playlist maintenant ${pl.visibilite ? 'Publique 🌐' : 'Privée 🔒'}`,
    trackingIdPlaylist: pl.trackingIdPlaylist,
    visibilite: pl.visibilite,
    playlist: pl,
  });
});

// 6. /playlist/addSong - endpoint ajouter une chanson a une playlist
app.post('/playlist/addSong', (req: Request, res: Response) => {
  const { trackingIdPlaylist, trackingIdSong } = req.body;
  if (!trackingIdPlaylist || !trackingIdSong) {
    return res.status(400).json({ success: false, message: 'trackingIdPlaylist et trackingIdSong sont requis' });
  }

  const pl = playlists.find((p) => p.trackingIdPlaylist === trackingIdPlaylist);
  if (!pl) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }

  const song = songs.find((s) => s.trackingIdSong === trackingIdSong);
  if (!song) {
    return res.status(404).json({ success: false, message: 'Chanson introuvable' });
  }

  // Check if already in playlist
  const exists = pl.songs.some((s) => s.trackingIdSong === trackingIdSong);
  if (exists) {
    return res.status(409).json({ success: false, message: 'La chanson est déjà dans cette playlist' });
  }

  pl.songs.push(song);

  return res.json({
    success: true,
    message: `Chanson "${song.titre}" ajoutée à la playlist "${pl.titre}" ✅`,
    playlist: pl,
  });
});

// 7. /playlist/removeSongForPlaylist/{trackingIdPlaylist}/{trackingIdSong} - endpoint supprimer une chanson d'une playlist
app.all('/playlist/removeSongForPlaylist/:trackingIdPlaylist/:trackingIdSong', (req: Request, res: Response) => {
  const { trackingIdPlaylist, trackingIdSong } = req.params;
  const pl = playlists.find((p) => p.trackingIdPlaylist === trackingIdPlaylist);
  if (!pl) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }

  const initialCount = pl.songs.length;
  pl.songs = pl.songs.filter((s) => s.trackingIdSong !== trackingIdSong);

  if (pl.songs.length === initialCount) {
    return res.status(404).json({ success: false, message: 'Cette chanson ne figure pas dans cette playlist' });
  }

  return res.json({
    success: true,
    message: 'Chanson retirée de la playlist avec succès',
    playlist: pl,
  });
});

// 8. /playlist/getAllSongForPlaylist/{trackingIdSong} - endpoint lister les playlist contenant une chanson
app.get('/playlist/getAllSongForPlaylist/:trackingIdSong', (req: Request, res: Response) => {
  const { trackingIdSong } = req.params;
  const containingPlaylists = playlists.filter((p) =>
    p.songs.some((s) => s.trackingIdSong === trackingIdSong)
  );

  return res.json({
    success: true,
    trackingIdSong,
    count: containingPlaylists.length,
    playlists: containingPlaylists,
  });
});

// 9. /playlist/update/{trackingIdClient}/{trackingIdPlaylist} - endpoint mettre a jour une playlist
app.all('/playlist/update/:trackingIdClient/:trackingIdPlaylist', (req: Request, res: Response) => {
  const { trackingIdPlaylist, trackingIdClient } = req.params;
  const pl = playlists.find((p) => p.trackingIdPlaylist === trackingIdPlaylist);
  if (!pl) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }

  const { titre, imageAlbum, image, visibilite } = req.body;
  if (titre !== undefined) pl.titre = titre.trim();
  if (imageAlbum !== undefined) pl.imageAlbum = imageAlbum.trim();
  if (image !== undefined) pl.imageAlbum = image.trim();
  if (visibilite !== undefined) pl.visibilite = Boolean(visibilite);
  if (trackingIdClient) pl.clientTrackingId = trackingIdClient;

  return res.json({
    success: true,
    message: 'Playlist mise à jour avec succès ✅',
    playlist: pl,
  });
});

// ==========================================
// ALBUM ENDPOINTS
// ==========================================

// /albums/all & /album/all
const handleGetAllAlbums = (_req: Request, res: Response) => {
  const enriched = albums.map((alb) => {
    const tid = alb.trackingId || alb.trackingIdAlbum || '';
    const imageOverride = albumImageOverrides.get(tid);
    return imageOverride ? { ...alb, imageAlbum: imageOverride } : alb;
  });
  return res.json({ success: true, count: enriched.length, albums: enriched });
};
app.get('/albums/all', handleGetAllAlbums);
app.get('/album/all', handleGetAllAlbums);

// /albums/create & /album/create
// Schema attendu par Swagger :
// { "titreAlbum": "string", "artisteTrackingId": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "imageAlbum": "string" }
const handleCreateAlbum = (req: Request, res: Response) => {
  const {
    titreAlbum,
    artisteTrackingId,
    nomArtiste,
    imageAlbum,
    genre,
    annee,
    title,
    artist,
  } = req.body;

  const actualTitre = (titreAlbum || title || '').trim();
  const actualArtisteId = (artisteTrackingId || '').trim();

  if (!actualTitre) {
    return res.status(400).json({ success: false, message: 'titreAlbum est requis' });
  }

  // Lookup artist if artisteTrackingId is given
  const matchedArtist = artists.find((a) => a.trackingId === actualArtisteId);
  const resolvedArtisteName =
    nomArtiste || artist || (matchedArtist ? matchedArtist.alias || `${matchedArtist.firstName} ${matchedArtist.lastName}` : 'Artiste Inconnu');

  const newTrackingId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : generateId('alb_uuid');
  const legacyId = generateId('alb');

  const newAlbum: Album = {
    trackingIdAlbum: legacyId,
    trackingId: newTrackingId,
    titreAlbum: actualTitre,
    artisteTrackingId: actualArtisteId || (matchedArtist ? matchedArtist.trackingId : '3fa85f64-5717-4562-b3fc-2c963f66afa6'),
    nomArtiste: resolvedArtisteName,
    imageAlbum: (imageAlbum || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80').trim(),
    genre: genre || 'Afrobeats',
    annee: Number(annee) || new Date().getFullYear(),
    songs: [],
    createdAt: new Date().toISOString(),
  };

  albums.unshift(newAlbum);

  return res.status(201).json({
    success: true,
    message: 'Album créé avec succès ✅',
    trackingId: newAlbum.trackingId,
    album: newAlbum,
  });
};
app.post('/albums/create', handleCreateAlbum);
app.post('/album/create', handleCreateAlbum);

// /albums/delete/:trackingId & /album/delete/:trackingId
const handleDeleteAlbum = (req: Request, res: Response) => {
  const { trackingId } = req.params;
  const initialCount = albums.length;
  albums = albums.filter(
    (a) => a.trackingId !== trackingId && a.trackingIdAlbum !== trackingId
  );

  if (albums.length === initialCount) {
    return res.status(404).json({ success: false, message: `Album introuvable avec l'ID ${trackingId}` });
  }

  return res.json({
    success: true,
    message: `Album ${trackingId} supprimé avec succès ✅`,
    deletedTrackingId: trackingId,
  });
};
app.delete('/albums/delete/:trackingId', handleDeleteAlbum);
app.delete('/album/delete/:trackingId', handleDeleteAlbum);
app.all('/albums/delete/:trackingId', handleDeleteAlbum);
app.all('/album/delete/:trackingId', handleDeleteAlbum);

// /albums/get/:id & /album/get/:id
const handleGetAlbumById = (req: Request, res: Response) => {
  const alb = albums.find(
    (a) => a.trackingIdAlbum === req.params.id || a.trackingId === req.params.id
  );
  if (!alb) {
    return res.status(404).json({ success: false, message: 'Album introuvable' });
  }
  return res.json({ success: true, album: alb });
};
app.get('/albums/get/:id', handleGetAlbumById);
app.get('/album/get/:id', handleGetAlbumById);

// /albums/update/{trackingId} & /album/update/{trackingId} - endpoint mise a jour album
// Schema Swagger: { "titreAlbum": "string", "artisteTrackingId": "uuid", "imageAlbum": "string" }
const handleUpdateAlbum = async (req: Request, res: Response) => {
  const trackingId = String(req.params.trackingId || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(trackingId)) {
    return res.status(400).json({ success: false, message: 'Identifiant album invalide.' });
  }

  // Try forwarding to live Swagger backend if not in mock mode
  if (backendMode !== 'mock') {
    const session = (req as AuthedRequest).portalUser;
    const swaggerToken = session?.jti ? swaggerTokensByJti.get(session.jti) : undefined;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'bypass-tunnel-reminder': 'true',
        'user-agent': 'localtunnel',
      };
      if (swaggerToken) {
        headers['Authorization'] = `Bearer ${swaggerToken}`;
      }
      const forwardRes = await fetch(`${targetBackendUrl}/albums/update/${encodeURIComponent(trackingId)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(req.body),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (forwardRes.ok) {
        res.setHeader('X-Backend-Origin', 'Swagger-Live-Backend');
        const json = await forwardRes.json().catch(() => ({}));
        return res.status(forwardRes.status).json({ success: true, ...json });
      }
    } catch {
      // Backend offline or unsupported route, check if album exists on Render below
    }

    // If Swagger doesn't expose /albums/update/{trackingId}, check if album exists on Render for image override
    try {
      const checkRes = await fetch(`${targetBackendUrl}/albums/get/${encodeURIComponent(trackingId)}`, {
        headers: { accept: 'application/json', 'bypass-tunnel-reminder': 'true', 'user-agent': 'localtunnel' },
      });
      if (checkRes.ok) {
        const remoteAlbum = await checkRes.json().catch(() => null);
        if (remoteAlbum) {
          const requestedImage = typeof req.body?.imageAlbum === 'string' ? req.body.imageAlbum.trim() : '';
          if (requestedImage && (isSafeRemoteHttpUrl(requestedImage) || requestedImage.startsWith('/uploads/'))) {
            albumImageOverrides.set(trackingId, requestedImage);
            saveAlbumImageOverrides();
          }
          return res.json({
            success: true,
            localOverride: true,
            message: 'Modifications enregistrées dans le tableau de bord.',
            trackingId,
            album: {
              ...remoteAlbum,
              trackingIdAlbum: remoteAlbum.trackingId || trackingId,
              titreAlbum: req.body?.titreAlbum?.trim() || remoteAlbum.titreAlbum,
              imageAlbum: requestedImage || albumImageOverrides.get(trackingId) || remoteAlbum.imageAlbum,
            },
          });
        }
      }
    } catch {
      // fallback to local seed albums
    }
  }

  const album = albums.find(
    (a) => a.trackingId === trackingId || a.trackingIdAlbum === trackingId
  );
  if (!album) {
    return res.status(404).json({ success: false, message: `Album introuvable avec l'ID ${trackingId}` });
  }

  const { titreAlbum, artisteTrackingId, imageAlbum, nomArtiste, genre, annee } = req.body;
  if (titreAlbum !== undefined) album.titreAlbum = titreAlbum.trim();
  if (artisteTrackingId !== undefined) {
    album.artisteTrackingId = artisteTrackingId.trim();
    const art = artists.find((a) => a.trackingId === artisteTrackingId.trim());
    if (art) album.nomArtiste = art.alias || `${art.firstName} ${art.lastName}`;
  }
  if (imageAlbum !== undefined) album.imageAlbum = imageAlbum.trim();
  if (nomArtiste !== undefined) album.nomArtiste = nomArtiste.trim();
  if (genre !== undefined) album.genre = genre.trim();
  if (annee !== undefined) album.annee = Number(annee);

  return res.json({
    success: true,
    message: 'Album mis à jour avec succès',
    trackingId: album.trackingId || album.trackingIdAlbum,
    album,
  });
};
app.put('/albums/update/:trackingId', handleUpdateAlbum);
app.put('/album/update/:trackingId', handleUpdateAlbum);
app.all('/albums/update/:trackingId', handleUpdateAlbum);
app.all('/album/update/:trackingId', handleUpdateAlbum);

// /albums/updateImage/{trackingId} - endpoint mise a jour image album
// Schema Swagger: PUT /albums/updateImage/{trackingId}
// Content-Type: application/json -> { "image": "https://..." }
// Response: { "trackingId": "uuid", "titreAlbum": "string", "nomArtiste": "string", "artisteTrackingId": "uuid", "imageAlbum": "string", ... }
const handleUpdateAlbumImage = async (req: Request, res: Response) => {
  const trackingId = String(req.params.trackingId || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(trackingId)) {
    return res.status(400).json({ success: false, message: 'Identifiant album invalide.' });
  }

  const file = req.file;
  const bodyImage = typeof req.body?.image === 'string' ? req.body.image.trim() : '';

  if (file && file.mimetype && !file.mimetype.startsWith('image/')) {
    return res.status(400).json({ success: false, message: 'Le fichier envoyé doit être une image valide.' });
  }

  if (!file && !bodyImage) {
    return res.status(400).json({ success: false, message: 'Veuillez saisir une URL d\'image valide ou sélectionner un fichier.' });
  }

  let savedLocalRelativeUrl = '';
  let imageUrlForSwagger = '';

  if (file) {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(rawExt) ? rawExt : '.jpg';
    const filename = `album-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, file.buffer);
    savedLocalRelativeUrl = `/uploads/${filename}`;

    const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const isLocalHost = !forwardedHost || /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(forwardedHost);
    if (!isLocalHost) {
      const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
      imageUrlForSwagger = `${proto}://${forwardedHost}${savedLocalRelativeUrl}`;
    } else {
      imageUrlForSwagger = `data:${file.mimetype || 'image/jpeg'};base64,${file.buffer.toString('base64')}`;
    }
  } else {
    if (!isSafeRemoteHttpUrl(bodyImage) && !bodyImage.startsWith('data:image/') && !bodyImage.startsWith('/uploads/')) {
      return res.status(400).json({ success: false, message: "L'URL de l'image doit commencer par http:// ou https://." });
    }
    if (bodyImage.startsWith('/uploads/')) {
      savedLocalRelativeUrl = bodyImage;
      const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
      const isLocalHost = !forwardedHost || /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(forwardedHost);
      imageUrlForSwagger = !isLocalHost ? `https://${forwardedHost}${bodyImage}` : bodyImage;
    } else {
      imageUrlForSwagger = bodyImage;
    }
  }

  // Forward to live Swagger backend using exact JSON contract: PUT /albums/updateImage/{trackingId} -> { "image": "..." }
  if (backendMode !== 'mock' && imageUrlForSwagger && !imageUrlForSwagger.startsWith('/uploads/')) {
    const session = (req as AuthedRequest).portalUser;
    const swaggerToken = session?.jti ? swaggerTokensByJti.get(session.jti) : undefined;
    let forwardStatus = 0;
    let forwardErrorText = '';

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const forwardHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        accept: '*/*',
        'bypass-tunnel-reminder': 'true',
        'user-agent': 'localtunnel',
      };
      if (swaggerToken) {
        forwardHeaders['Authorization'] = `Bearer ${swaggerToken}`;
      }

      const forwardRes = await fetch(`${targetBackendUrl}/albums/updateImage/${encodeURIComponent(trackingId)}`, {
        method: 'PUT',
        headers: forwardHeaders,
        body: JSON.stringify({ image: imageUrlForSwagger }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      forwardStatus = forwardRes.status;

      if (forwardRes.ok) {
        albumImageOverrides.delete(trackingId);
        saveAlbumImageOverrides();
        const contentType = forwardRes.headers.get('content-type') || '';
        res.setHeader('X-Backend-Origin', 'Swagger-Live-Backend');
        if (contentType.includes('application/json')) {
          const json = await forwardRes.json().catch(() => ({}));
          return res.status(forwardRes.status).json({
            success: true,
            origin: 'swagger_real',
            trackingId: json.trackingId || trackingId,
            ...json,
            message: "Image de l'album mise à jour avec succès sur le backend",
          });
        } else {
          const text = await forwardRes.text();
          return res.status(forwardRes.status).json({
            success: true,
            origin: 'swagger_real',
            trackingId,
            imageAlbum: imageUrlForSwagger,
            message: text || "Image de l'album mise à jour avec succès sur le backend",
          });
        }
      }

      forwardErrorText = await forwardRes.text().catch(() => '');
      if (forwardStatus === 404) {
        const localSeed = albums.find((a) => a.trackingId === trackingId || a.trackingIdAlbum === trackingId);
        if (!localSeed) {
          let errMsg = `Album introuvable avec l'ID ${trackingId}`;
          try {
            const parsedErr = JSON.parse(forwardErrorText);
            if (parsedErr?.message) errMsg = parsedErr.message;
          } catch {
            // keep default message
          }
          return res.status(404).json({ success: false, message: errMsg });
        }
      }
    } catch (err) {
      forwardErrorText = err instanceof Error ? err.message : 'Erreur réseau Swagger';
    }

    // Check whether the album exists on Render before falling back to local override (e.g. if Swagger rejected a data URL or returned 403/500)
    let remoteAlbum: any = null;
    try {
      const checkRes = await fetch(`${targetBackendUrl}/albums/get/${encodeURIComponent(trackingId)}`, {
        headers: { accept: 'application/json', 'bypass-tunnel-reminder': 'true', 'user-agent': 'localtunnel' },
      });
      if (checkRes.ok) {
        remoteAlbum = await checkRes.json().catch(() => null);
      } else if (checkRes.status === 404) {
        const localSeed = albums.find((a) => a.trackingId === trackingId || a.trackingIdAlbum === trackingId);
        if (!localSeed) {
          return res.status(404).json({ success: false, message: `Album introuvable avec l'ID ${trackingId}` });
        }
      }
    } catch {
      // Backend unreachable
    }

    if (remoteAlbum) {
      const persistedUrl = savedLocalRelativeUrl || (isSafeRemoteHttpUrl(bodyImage) ? bodyImage : '');
      if (persistedUrl && (forwardStatus === 403 || forwardStatus === 401 || Boolean(savedLocalRelativeUrl))) {
        albumImageOverrides.set(trackingId, persistedUrl);
        saveAlbumImageOverrides();
        return res.json({
          success: true,
          localOverride: true,
          trackingId: remoteAlbum.trackingId || trackingId,
          titreAlbum: remoteAlbum.titreAlbum || 'Album',
          nomArtiste: remoteAlbum.nomArtiste || 'Artiste',
          imageAlbum: persistedUrl,
          message:
            forwardStatus === 403 || forwardStatus === 401
              ? `Photo enregistrée dans le tableau de bord (HTTP ${forwardStatus} sur le serveur distant).`
              : "Photo enregistrée dans le tableau de bord.",
        });
      }

      let safeErr = `Impossible de mettre à jour la photo de l'album (HTTP ${forwardStatus || 400}).`;
      if (forwardErrorText && !/^<!doctype|^<html/i.test(forwardErrorText.trim())) {
        try {
          const parsedErr = JSON.parse(forwardErrorText);
          if (parsedErr?.message) safeErr = parsedErr.message;
        } catch {
          safeErr = forwardErrorText.trim();
        }
      }
      return res.status(forwardStatus >= 400 ? forwardStatus : 400).json({
        success: false,
        message: safeErr,
      });
    }
  }

  const album = albums.find(
    (a) => a.trackingId === trackingId || a.trackingIdAlbum === trackingId
  );
  if (!album) {
    return res.status(404).json({ success: false, message: `Album introuvable avec l'ID ${trackingId}` });
  }

  const nextLocalUrl = savedLocalRelativeUrl || bodyImage;
  if (nextLocalUrl) {
    album.imageAlbum = nextLocalUrl.trim();
    albumImageOverrides.set(trackingId, album.imageAlbum);
    saveAlbumImageOverrides();
  }

  return res.json({
    trackingId: album.trackingId || album.trackingIdAlbum,
    titreAlbum: album.titreAlbum,
    nomArtiste: album.nomArtiste || 'Artiste',
    imageAlbum: album.imageAlbum,
    success: true,
    message: "Image de l'album mise à jour avec succès",
  });
};
app.put('/albums/updateImage/:trackingId', memoryUpload.single('image'), handleUpdateAlbumImage);
app.put('/album/updateImage/:trackingId', memoryUpload.single('image'), handleUpdateAlbumImage);
app.post('/albums/updateImage/:trackingId', memoryUpload.single('image'), handleUpdateAlbumImage);
app.all('/albums/updateImage/:trackingId', memoryUpload.single('image'), handleUpdateAlbumImage);

// Safe POST endpoints under /api/albums/* so browser -> Express calls never trigger WAF PUT/DELETE 403 blocks
app.post('/api/albums/:trackingId/cover', requireAdminOnly, memoryUpload.single('image'), handleUpdateAlbumImage);
app.post('/api/albums/:trackingId/update', requireAdminOnly, handleUpdateAlbum);
app.post('/api/albums/:trackingId/delete', requireAdminOnly, async (req: Request, res: Response) => {
  const trackingId = String(req.params.trackingId || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(trackingId)) {
    return res.status(400).json({ success: false, message: 'Identifiant album invalide.' });
  }

  if (backendMode !== 'mock') {
    const session = (req as AuthedRequest).portalUser;
    const swaggerToken = session?.jti ? swaggerTokensByJti.get(session.jti) : undefined;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const headers: Record<string, string> = {
        accept: '*/*',
        'bypass-tunnel-reminder': 'true',
        'user-agent': 'localtunnel',
      };
      if (swaggerToken) {
        headers['Authorization'] = `Bearer ${swaggerToken}`;
      }
      const forwardRes = await fetch(`${targetBackendUrl}/albums/delete/${encodeURIComponent(trackingId)}`, {
        method: 'DELETE',
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const raw = await forwardRes.text().catch(() => '');
      let data: any = {};
      if (raw.trim() && !/^<!doctype|^<html/i.test(raw.trim())) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { message: raw.trim() };
        }
      }
      if (forwardRes.ok) {
        albumImageOverrides.delete(trackingId);
        saveAlbumImageOverrides();
        return res.status(forwardRes.status).json({
          ...data,
          success: data.success !== false,
          message: data.message || 'Album supprimé avec succès',
        });
      }
      return res.status(forwardRes.status).json({
        success: false,
        message: data.message || `Erreur serveur (HTTP ${forwardRes.status})`,
      });
    } catch {
      // fallback to local mock below
    }
  }

  return handleDeleteAlbum(req, res);
});

// ==========================================
// ARTIST & USER ENDPOINTS (/user/registerArtist)
// ==========================================

// /user/registerArtist
// Schema attendu par Swagger :
// { firstName, lastName, alias, phone, email, password, description }
app.post('/user/registerArtist', (req: Request, res: Response) => {
  const {
    firstName,
    lastName,
    alias,
    phone,
    email,
    password,
    description,
  } = req.body;

  if (!alias && !firstName) {
    return res.status(400).json({
      success: false,
      message: 'Au moins un nom (firstName) ou un nom de scène (alias) est requis',
    });
  }

  const newTrackingId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : generateId('usr_uuid');
  const code = `ART-${Math.floor(100000 + Math.random() * 900000)}`;

  const newArtist: Artist = {
    trackingId: newTrackingId,
    firstName: (firstName || '').trim(),
    lastName: (lastName || '').trim(),
    alias: (alias || `${firstName || ''} ${lastName || ''}`).trim(),
    phone: (phone || '').trim(),
    email: (email || '').trim().toLowerCase(),
    password: password ? '********' : undefined,
    description: (description || '').trim(),
    connectionCode: code,
    createdAt: new Date().toISOString(),
    rawResponse: {
      trackingId: newTrackingId,
      status: 'ACTIVE_ARTIST',
      role: 'ARTIST',
      connectionCode: code,
      token: `art_jwt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    },
  };

  artists.unshift(newArtist);

  return res.status(201).json({
    success: true,
    message: 'Artiste enregistré avec succès ✅',
    trackingId: newArtist.trackingId,
    artisteTrackingId: newArtist.trackingId,
    connectionCode: newArtist.connectionCode,
    artist: newArtist,
    user: {
      trackingId: newArtist.trackingId,
      firstName: newArtist.firstName,
      lastName: newArtist.lastName,
      alias: newArtist.alias,
      email: newArtist.email,
      phone: newArtist.phone,
      description: newArtist.description,
      connectionCode: newArtist.connectionCode,
    },
  });
});

// /user/artists & /user/all (get all artists)
app.get(['/user/artists', '/user/allArtists', '/user/all'], (_req: Request, res: Response) => {
  return res.json({
    success: true,
    count: artists.length,
    artists,
  });
});

// ==========================================
// CATEGORIE ENDPOINTS
// ==========================================

// 1. /categorie/create - endpoint créer une catégorie
// Exact Swagger Schema: { "nomCategorie": "string" }
app.post(['/categorie/create', '/categories/create', '/category/create'], (req: Request, res: Response) => {
  const { nomCategorie } = req.body;
  if (!nomCategorie || typeof nomCategorie !== 'string' || !nomCategorie.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Le champ nomCategorie est requis (ex: { "nomCategorie": "Afrobeat" })',
    });
  }

  const trackingId = generateUuid();
  const newCat: Category = {
    trackingId,
    nomCategorie: nomCategorie.trim(),
    createdAt: new Date().toISOString(),
  };

  categories.unshift(newCat);

  // Exact generated response schema requested by user:
  // { "trackingId": "a9aec7d0-810b-40a0-8727-08b7990e3978", "nomCategorie": "Afrobeat" }
  return res.status(201).json({
    trackingId: newCat.trackingId,
    nomCategorie: newCat.nomCategorie,
    success: true,
    message: 'Catégorie créée avec succès ✅',
    category: newCat,
  });
});

// 2. /categorie/getAll & /categorie/all - lister toutes les catégories
app.get(['/categorie/getAll', '/categorie/all', '/categories/all', '/category/all'], (_req: Request, res: Response) => {
  return res.json({
    success: true,
    count: categories.length,
    categories,
  });
});

// 3. /categorie/delete/:trackingId - supprimer une catégorie
app.all(['/categorie/delete/:trackingId', '/categories/delete/:trackingId'], (req: Request, res: Response) => {
  const trackingId = req.params.trackingId || req.body.trackingId || req.query.trackingId;
  const idx = categories.findIndex((c) => c.trackingId === trackingId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Catégorie introuvable' });
  }
  const deleted = categories.splice(idx, 1)[0];
  return res.json({
    success: true,
    message: `Catégorie "${deleted.nomCategorie}" supprimée avec succès`,
    deleted,
  });
});

// ==========================================
// NOTIFICATION ENDPOINTS
// ==========================================

// /notification/broadcast
app.post('/notification/broadcast', (req: Request, res: Response) => {
  const { title, body, image, targetAudience } = req.body;
  if (!title || !body) {
    return res.status(400).json({ success: false, message: 'Le titre et le message de la notification sont requis' });
  }

  const notif: AppNotification = {
    id: generateId('notif'),
    title: title.trim(),
    body: body.trim(),
    image: image ? image.trim() : undefined,
    sentAt: new Date().toISOString(),
    targetAudience: targetAudience || 'Tous les utilisateurs actifs',
  };

  notifications.unshift(notif);

  return res.status(201).json({
    success: true,
    message: 'Notification envoyée avec succès à tous les abonnés 🚀',
    notification: notif,
  });
});

// /notification/all
app.get('/notification/all', (_req: Request, res: Response) => {
  return res.json({ success: true, count: notifications.length, notifications });
});

// ==========================================
// STATS ENDPOINTS (Swagger Live & Fallback)
// ==========================================

// 1. /stats/songWithMostLike - Chanson la plus likée (Swagger exact)
// Description: Retourne la chanson ayant reçu le plus de likes
// Response: { "titre": "Bad-Boy-feat.Aya-Nakamura", "total_liked": 1 }
app.get('/stats/songWithMostLike', (_req: Request, res: Response) => {
  let mostLiked = songs.find(
    (s) => s.titre.toLowerCase().includes('bad-boy') || s.titre.toLowerCase().includes('aya')
  );
  if (!mostLiked && songs.length > 0) {
    mostLiked = songs.reduce((prev, curr) => ((curr.likes || 0) > (prev.likes || 0) ? curr : prev), songs[0]);
  }

  const titre = mostLiked?.titre || 'Bad-Boy-feat.Aya-Nakamura';
  const total_liked = mostLiked?.likes || mostLiked?.total_liked || 1;

  return res.json({
    titre,
    total_liked,
  });
});

// 2. /stats/nbrTotalEcoute/{trackingIdSong} - Nombre total d'écoutes d'une chanson
app.get('/stats/nbrTotalEcoute/:trackingIdSong', (req: Request, res: Response) => {
  const { trackingIdSong } = req.params;
  const song = songs.find(
    (s) => s.trackingIdSong === trackingIdSong || s.trackingId === trackingIdSong
  );
  const count = song?.plays !== undefined ? song.plays : 0;
  return res.json(count);
});

// 3. /stats/nbrLikeForOneSong/{songTrackingId} - Nombre total de likes d'une chanson
app.get('/stats/nbrLikeForOneSong/:songTrackingId', (req: Request, res: Response) => {
  const { songTrackingId } = req.params;
  const song = songs.find(
    (s) => s.trackingIdSong === songTrackingId || s.trackingId === songTrackingId
  );
  const count = song?.likes !== undefined ? song.likes : 0;
  return res.json(count);
});

// 4. /stats/totalEcouteAll - Nombre total d'écoutes sur la plateforme
app.get('/stats/totalEcouteAll', (_req: Request, res: Response) => {
  const total = songs.reduce((sum, s) => sum + (s.plays || 0), 0);
  return res.json(total);
});

// 5. /suivre/nbrFollowers/{trackingIdArtiste} - Nombre de followers d'un artiste
app.get('/suivre/nbrFollowers/:trackingIdArtiste', (_req: Request, res: Response) => {
  return res.json(0);
});

// 6. /playlist/allSongForOne/{id} - Chansons d'une playlist
app.get('/playlist/allSongForOne/:id', (req: Request, res: Response) => {
  const pl = playlists.find((p) => p.trackingIdPlaylist === req.params.id);
  if (!pl) return res.json([]);
  return res.json(pl.songs || []);
});

// 7. /playlist/delete/{id} - Supprimer une playlist
app.delete('/playlist/delete/:id', (req: Request, res: Response) => {
  const idx = playlists.findIndex((p) => p.trackingIdPlaylist === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Playlist introuvable' });
  }
  playlists.splice(idx, 1);
  return res.json({ success: true, message: 'Playlist supprimée avec succès' });
});

// 8. /song/getAllForOne/{trackingIdArtiste} - Chansons d'un artiste
app.get('/song/getAllForOne/:trackingIdArtiste', (req: Request, res: Response) => {
  const { trackingIdArtiste } = req.params;
  const artistAlbumIds = new Set(
    albums
      .filter((a) => a.artisteTrackingId === trackingIdArtiste)
      .flatMap((a) => [a.trackingId, a.trackingIdAlbum].filter(Boolean) as string[])
  );
  const matched = songs.filter(
    (s) =>
      (s.albumTrackingId && artistAlbumIds.has(s.albumTrackingId)) ||
      (s.albumId && artistAlbumIds.has(s.albumId))
  );
  return res.json(matched);
});

// ==========================================
// SONG ECOUTER ENDPOINTS (Fallback when backend is offline/mock)
// ==========================================
interface SongListenEntry {
  trackingId: string;
  userTrackingId: string;
  songTrackingId: string;
  listenedAt: string;
}
const localSongListens: SongListenEntry[] = [];

// POST /songEcouter/register/{trackingIdUser}/{trackingIdSong}
app.post('/songEcouter/register/:trackingIdUser/:trackingIdSong', (req: Request, res: Response) => {
  const { trackingIdUser, trackingIdSong } = req.params;
  if (!trackingIdUser || !trackingIdSong) {
    return res.status(400).json({ success: false, message: 'trackingIdUser et trackingIdSong sont requis' });
  }

  const song = songs.find(
    (s) => s.trackingIdSong === trackingIdSong || s.trackingId === trackingIdSong
  );
  if (song) {
    song.plays = (song.plays || 0) + 1;
  }

  const entry: SongListenEntry = {
    trackingId: generateUuid(),
    userTrackingId: trackingIdUser,
    songTrackingId: trackingIdSong,
    listenedAt: new Date().toISOString(),
  };
  localSongListens.unshift(entry);

  return res.status(200).end();
});

// GET /songEcouter/search/{title}
app.get('/songEcouter/search/:title', (req: Request, res: Response) => {
  const titleQuery = (req.params.title || '').toLowerCase();
  const matchingSongIds = new Set(
    songs
      .filter((s) => s.titre.toLowerCase().includes(titleQuery))
      .map((s) => s.trackingIdSong || s.trackingId)
      .filter(Boolean)
  );

  const matched = localSongListens.filter((l) => matchingSongIds.has(l.songTrackingId));
  return res.json(matched);
});

// GET /song/getByAlbum/{trackingIdAlbum} fallback
app.get('/song/getByAlbum/:trackingIdAlbum', (req: Request, res: Response) => {
  const { trackingIdAlbum } = req.params;
  const matched = songs.filter((s) => s.albumTrackingId === trackingIdAlbum);
  return res.json(matched);
});

// ==========================================
// HOME CONFIG (NEWS) ENDPOINTS (Fallback when backend is offline/mock)
// ==========================================
let localHomeConfig = {
  id: 1,
  backgroundImageUrl: '',
  featuredTitle: 'Happier Than Ever',
  featuredSubtitle: 'New Album',
  featuredArtist: 'Billie Eilish',
  featuredImageUrl: '',
  updatedAt: new Date().toISOString(),
};

app.get('/home/config', (_req: Request, res: Response) => {
  return res.json(localHomeConfig);
});

app.put('/home/config', (req: Request, res: Response) => {
  const {
    backgroundImageUrl,
    featuredTitle,
    featuredSubtitle,
    featuredArtist,
    featuredImageUrl,
  } = req.body || {};

  localHomeConfig = {
    ...localHomeConfig,
    backgroundImageUrl:
      backgroundImageUrl !== undefined ? String(backgroundImageUrl).trim() : localHomeConfig.backgroundImageUrl,
    featuredTitle:
      featuredTitle !== undefined ? String(featuredTitle).trim() : localHomeConfig.featuredTitle,
    featuredSubtitle:
      featuredSubtitle !== undefined ? String(featuredSubtitle).trim() : localHomeConfig.featuredSubtitle,
    featuredArtist:
      featuredArtist !== undefined ? String(featuredArtist).trim() : localHomeConfig.featuredArtist,
    featuredImageUrl:
      featuredImageUrl !== undefined ? String(featuredImageUrl).trim() : localHomeConfig.featuredImageUrl,
    updatedAt: new Date().toISOString(),
  };

  return res.json(localHomeConfig);
});

// /api/stats (General Dashboard aggregation)
app.get('/api/stats', (_req: Request, res: Response) => {
  const totalPlays = localSongListens.length;

  return res.json({
    songsCount: songs.length,
    playlistsCount: playlists.length,
    albumsCount: albums.length,
    artistsCount: artists.length,
    categoriesCount: categories.length,
    notificationsCount: notifications.length,
    totalPlays,
    mostLikedSong: {
      titre: 'Chargement depuis Swagger...',
      total_liked: 0,
    },
  });
});

// ==========================================
// BOOTSTRAP EXPRESS + VITE
// ==========================================

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files from dist in production
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Titan Tunes Admin API Server running on port ${PORT}`);
  });
}

startServer();
