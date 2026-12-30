/* Places Admin One-Stop on its own page where people sign in, such as Spaceship. Use it instead of start.js.
   The page says where the server's desk is: <main id="app" data-desk="/api/desk"></main> */
import { mount } from './app.js';
import { tables, trial } from './config.js';
import { shared } from './shared.js';
const box = document.getElementById('app'), source = shared(box.dataset.desk);
// The AI is the server's own. The page sends it the question with every name taken out, and the server writes what it is asked to do with it
const ai = { get name() { return source.ai(); }, ready: () => !!source.ai(), ask: (_, text, when) => source.think(text, when) };
mount(box, { source, tables, ai, clock: trial.clock, brand: `<a class="brand" href="#/"><img src="${new URL('assets/crest.png', import.meta.url).href}" alt="" width="146" height="183"><b>Admin One-Stop</b></a>` });
