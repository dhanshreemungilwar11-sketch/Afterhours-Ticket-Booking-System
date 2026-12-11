/** Which backend to talk to. See .env.example. */
export const API_MODE = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
export const IS_MOCK = API_MODE === 'mock';
