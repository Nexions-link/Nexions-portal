// Upright, hand-placed objects: bounded reach, continuous horizontal support,
// and enough free space for the actual footprint and height.
export const reach=1.82;
export const floorInset=.007;
export const supportOffsets=[[0,0],[.74,0],[-.74,0],[0,.74],[0,-.74],[.51,.51],[-.51,.51],[.51,-.51],[-.51,-.51]];
export function stableFootprint(base,heights){
 return heights.length===supportOffsets.length&&heights.every(h=>Number.isFinite(h)&&Math.abs(h-base)<=.014);
}
export function fitsApartment(p,r){
 return p.x-r>=floorInset&&p.x+r<=9.1-floorInset&&p.z-r>=floorInset&&p.z+r<=6.1-floorInset&&p.y>=-.008&&p.y<2.34;
}
export function clashes(p,item,other){
 return Math.hypot(p.x-other.p.x,p.z-other.p.z)<item.r+other.r+.007&&p.y<other.p.y+other.h-.004&&p.y+item.h>other.p.y+.004;
}
