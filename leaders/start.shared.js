/* Starts the app in a place with a sign in, such as Spaceship. The server there runs server/desk.js, and gives it the email that the sign in found. */
import { mount } from './app.js';
import { shared } from './source.js';
mount(document.getElementById('app'), { source: shared('api/desk') });
