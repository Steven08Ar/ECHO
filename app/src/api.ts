import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Sin EXPO_PUBLIC_API_URL se asume el backend en el mismo equipo que sirve la app (puerto 8000).
function defaultUrl() {
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:8000`;
}
const API = process.env.EXPO_PUBLIC_API_URL || defaultUrl();

export type EventType = 'compra' | 'uso' | 'falla' | 'mantenimiento';
export type EchoObject = { codigo: string; nombre: string; marca: string | null; modelo: string | null; descripcion?: string | null };
export type EchoEvent = {
  id: number; fecha: string; tipo: EventType; descripcion: string; rol_autor: string;
  costo?: string | null; autor?: string | null; publico?: boolean;
};
export type Detail = { objeto: EchoObject; rol: string | null; tipos_permitidos: EventType[]; eventos: EchoEvent[] };
export type Draft = { tipo: EventType; descripcion: string; costo: number | null; fecha: string };
export type Answer = { respuesta: string; advertencia: string | null };

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T>(path: string, token?: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(`No hay conexión con el servidor (${API})`, 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : 'Revise los datos enviados';
    throw new ApiError(detail, res.status);
  }
  return data as T;
}
