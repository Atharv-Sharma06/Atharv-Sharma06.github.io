import {boot} from './desktop.js?v=14';
import {projects} from './projects.js?v=14';
import {files} from './work.js?v=research3';
import {shared} from './site.js?v=14';
boot(shared,[...projects,...files]);
