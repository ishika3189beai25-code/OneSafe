import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built site work from any folder or static host
export default defineConfig({ base: '/OneSafe/', plugins: [react()] });
