/* Starts the trial: made up people, kept on this device. start.shared.js is the one for a place with a sign in. */
import { mount } from './app.js';
import { onDevice } from './source.js';
import { sample, SAMPLE_SCHOOLS } from './sample.js';
const [schools, { modules }] = await Promise.all([['schools', { clusters: {} }], ['modules', { modules: [] }]].map(([n, none]) => fetch(new URL(`content/${n}.json`, import.meta.url)).then(r => r.json()).catch(() => none)));
const clusters = Object.fromEntries(Object.entries(schools.clusters).map(([c, s]) => [c, [...s, ...(SAMPLE_SCHOOLS[c] ?? [])]]));
mount(document.getElementById('app'), { source: onDevice({ sample, clusters, modules }) });
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {});
