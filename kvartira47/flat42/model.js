import {workshop} from './geometry.js';
import {buildShell} from './plan.js';
import {glazing} from './windows.js';
import {details} from './details.js';
import {hall} from './hall.js?v=3';
import {office} from './office.js';
import {bedroom} from './bedroom.js';
import {living} from './living.js?v=2';
import {kitchen} from './kitchen.js';
import {bath} from './bath.js';

export function model(){
 const g=workshop(),s=buildShell(g),d=details(g);
 glazing(g);d.decorations();
 hall(g,d);office(g,d);bedroom(g,d);living(g,d);kitchen(g,d,s);bath(g,d,s);
 g.pack();
 return g;
}
