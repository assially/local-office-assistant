import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
export const packageRoot = path.resolve(
  process.env.OFFICE_LIBRE_PACKAGE || path.join(project, 'node_modules', 'libre-webui')
);

export function appEnvironment() {
  return {
    ...process.env,
    DATA_DIR: path.resolve(process.env.OFFICE_DATA_DIR || path.join(project, '.local-data')),
    WEBUI_HOST: '127.0.0.1',
    PORT: process.env.OFFICE_PORT || '8787',
    OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  };
}

export function backendModule(relativePath) {
  return import(pathToFileURL(path.join(packageRoot, 'backend', 'dist', relativePath)).href);
}
