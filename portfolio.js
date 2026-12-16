import {boot} from './desktop.js?v=5';
import {projects,site} from './projects.js';
import {files} from './work.js';
boot(site,[...projects,...files]);
