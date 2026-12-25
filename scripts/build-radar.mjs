import {build} from 'vite';
await build({configFile:false, publicDir:false, build:{
  emptyOutDir:false,outDir:"public/research",target:"es2022",
  lib:{entry:"src/research/trends.ts",name:"YFindResearch",formats:["iife"],fileName:()=>"radar-view.js"}
}});
