import {boot} from './desktop.js?v=craft1';
import {projects} from './projects.js?v=proof1';
import {files} from './work.js?v=studio1';
import {shared} from './site.js?v=14';
boot(shared,[...projects,...files]);
