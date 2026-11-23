/** Base URL of the backend API (always ends in /api). Shared by axios and the image loader. */
export const resolveBaseUrl = (): string => {
  const env = (import.meta as any).env ?? {};
  const envUrl: string | undefined = env.VITE_API_URL || env.VITE_BACKEND_URL;
  if (envUrl) {
    const cleanUrl = envUrl.trim().replace(/\/+$/, '');
    return cleanUrl.endsWith('/api') ? cleanUrl : `${cleanUrl}/api`;
  }
  const hosted = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
  if (env.PROD || hosted) return 'https://hara-workshop.onrender.com/api';
  return '/api';
};
