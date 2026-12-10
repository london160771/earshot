import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

createApp({ config: loadConfig({}) });
console.log('Server modules load: ok');
