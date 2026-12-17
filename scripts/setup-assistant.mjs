import { stat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { appEnvironment, backendModule } from './runtime.mjs';

const [username, ...extra] = process.argv.slice(2);
if (!username || extra.length) {
  console.error('Usage: npm run setup -- <existing-local-username>');
  process.exitCode = 1;
} else {
  try { await setup(username); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

async function setup(username) {
  Object.assign(process.env, appEnvironment());
  if (!(await stat(path.join(process.env.DATA_DIR, 'data.sqlite')).catch(() => null))?.isFile()) {
    throw new Error('Start the dashboard and create an account before running setup.');
  }
  if (!(await stat(path.join(process.env.DATA_DIR, '.encryption_key')).catch(() => null))?.isFile() && !process.env.ENCRYPTION_KEY) {
    throw new Error('Use the same data directory and encryption configuration as the dashboard.');
  }
  const preset = JSON.parse(await readFile(new URL('../assistant/persona.json', import.meta.url), 'utf8'));
  const model = process.env.OFFICE_MODEL || preset.model;
  const models = await fetch(new URL('/api/tags', process.env.OLLAMA_BASE_URL), { signal: AbortSignal.timeout(8000) });
  if (!models.ok || !(await models.json()).models?.some(entry => entry.name === model)) {
    throw new Error('Install the requested model in Ollama first: ' + model);
  }

  const { encryptionService } = await backendModule('services/encryptionService.js');
  const { getPersistence, closePersistence } = await backendModule('persistence/index.js');
  try {
    await (await backendModule('platform/storage/index.js')).initializePlatformStorageRuntime({
      persistence: getPersistence(encryptionService),
      cipher: encryptionService,
      env: process.env,
    });
    const { userModel } = await backendModule('models/userModel.js');
    const { personaService } = await backendModule('services/personaService.js');
    const { default: preferences } = await backendModule('services/preferencesService.js');
    const { default: chatService } = await backendModule('services/chatService.js');
    const account = (await userModel.getAllUsers()).find(user => user.username === username);
    if (!account) throw new Error('No local account matches the supplied username.');

    const existing = (await personaService.getPersonasWithShared(account.id)).find(
      item => item.name === preset.name && item.user_id === account.id,
    );
    if (existing && existing.model !== model) {
      throw new Error('A persona with that name already uses a different model. Change it explicitly in the dashboard.');
    }
    const persona = existing || await personaService.importPersona({ ...preset, model }, account.id);
    const pinned = await preferences.getModelGenerationOptions(model, account.id);
    const context = Math.min(pinned.num_ctx || preset.params.context_window, preset.params.context_window);
    if (pinned.num_ctx !== context) await preferences.setModelGenerationOptions(model, { ...pinned, num_ctx: context }, account.id);

    const modelRef = 'persona:' + persona.id;
    const chat = (await chatService.getAllSessions(account.id)).find(
      session => session.model === modelRef && session.title === preset.name,
    ) || await chatService.createSession(modelRef, preset.name, account.id, persona.id, { providerType: 'ollama' });
    console.log('Open http://127.0.0.1:' + process.env.PORT + '/c/' + chat.id);
  } finally {
    await closePersistence();
  }
}
