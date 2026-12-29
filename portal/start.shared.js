/* Places Admin One-Stop on its own page where people sign in, such as Spaceship. Use it instead of start.js.
   The page says where the server's desk is: <main id="app" data-desk="/api/desk"></main> */
import { mount } from './app.js';
import { tables, trial } from './config.js';
import { shared } from './shared.js';
const box = document.getElementById('app');
mount(box, { source: shared(box.dataset.desk), tables, clock: trial.clock, brand: `<a class="brand" href="#/"><img src="${new URL('assets/crest.png', import.meta.url).href}" alt="" width="146" height="183"><b>Admin One-Stop</b></a>` });
