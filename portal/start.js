/* Places Admin One-Stop on its own page, for testing here. */
import { mount } from './app.js';
import { trial } from './config.js';
mount(document.getElementById('app'), { ...trial, brand: '<a class="brand" href="#/"><img src="assets/crest.png" alt="" width="146" height="183"><b>Admin One-Stop</b></a>' });
