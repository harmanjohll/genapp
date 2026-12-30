/* Places Admin One-Stop on its own page, for testing here. */
import { mount } from './app.js';
import { trial } from './config.js';
import { gemini } from './ask.js';
// Ask Gemini, with a teacher's own key kept on this device. Only here: Spaceship's page never has it. Without it the app still answers the common questions
const own = { get: () => { try { return localStorage.getItem('aos.gemini') ?? ''; } catch { return ''; } }, set: k => { try { if (k) localStorage.setItem('aos.gemini', k); else localStorage.removeItem('aos.gemini'); } catch { /* private window */ } } };
mount(document.getElementById('app'), { ...trial, ai: { ...gemini(own.get), key: own }, brand: '<a class="brand" href="#/"><img src="assets/crest.png" alt="" width="146" height="183"><b>Admin One-Stop</b></a>' });
