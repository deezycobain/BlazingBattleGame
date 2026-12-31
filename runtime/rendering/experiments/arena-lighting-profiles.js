(()=>{
'use strict';
// Values are strengths of channel gains, not replacement sprite colors.
// Cast direction and softness are defined in arena-actor-shadows.js.
window.BlazingArenaLightingProfiles=Object.freeze({
 ashline:{ambientColor:'#e5c1a2',ambientIntensity:.12,lightColor:'#ffcb89',lightIntensity:.13,reflection:'#d08a53'},
 'absolute-zero':{ambientColor:'#a9cee9',ambientIntensity:.14,lightColor:'#cceaff',lightIntensity:.13,reflection:'#82bfed'},
 moonveil:{ambientColor:'#a5c9df',ambientIntensity:.13,lightColor:'#d8eeff',lightIntensity:.11,reflection:'#7eabb6'},
 'astral-sanctuary':{ambientColor:'#c0abd9',ambientIntensity:.08,lightColor:'#edc6fa',lightIntensity:.07,reflection:'#a083c4',zones:[
  // Art UVs are projected onto the same world plane as the fixed camera plate.
  {points:[[.807,.355],[.872,.355],[.596,.875],[.285,1]],
   ambient:'#fff1de',reflection:'#ff9050',intensity:.76,transition:27,direction:[.55,-.84]}
 ]},
 'crimson-eclipse':{ambientColor:'#e4c8be',ambientIntensity:.05,lightColor:'#ffddbd',lightIntensity:.06,reflection:'#d1ae9a',zones:[
  {points:[[0,.80],[.068,.831],[.049,.864],[.71,1],[0,1]],
   ambient:'#b4c4e4',reflection:'#7d96d5',intensity:.55,transition:17}
 ]},
 'eclipse-of-the-dunes':{ambientColor:'#e9cba1',ambientIntensity:.12,lightColor:'#ffdbab',lightIntensity:.14,reflection:'#e4a661'},
 'nether-court':{ambientColor:'#d4b6c1',ambientIntensity:.09,lightColor:'#edd1db',lightIntensity:.08,reflection:'#e78e95'}
});
})();
