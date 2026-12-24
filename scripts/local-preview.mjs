import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
const root = process.cwd();
let html = await fs.readFile("dist/index.html", "utf8");
html = html.replace(/<script>if \(location.protocol === "file:"\)[\s\S]*?<\/script>/, "");
// The file-only redirect is unnecessary in the hosted build and blocked by its script policy.
await fs.writeFile("dist/index.html", html);
const entry = html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/);
if (!entry) throw Error("Built JavaScript entry missing");
const chunks=await fs.readdir("dist/assets");
const appChunk=chunks.find(n=>/^main-.*\.js$/.test(n));
const result = await build({entryPoints:[appChunk ? path.join(root,"dist/assets",appChunk) : path.join(root,"dist",entry[1])],bundle:true,define:{"location.protocol":"\"https:\""},format:"iife",write:false,minify:true,target:"es2022"});
html = html.replace(entry[0], () => "<script>window.addEventListener(\"DOMContentLoaded\",()=>{" + result.outputFiles[0].text.replace(/<\/script/gi,"<\\/script") + "});</script>");
const requireCss=await cssMap();
const extraCss=new Map(await Promise.all(chunks.filter(n=>n.endsWith(".css")).map(async n=>[n,await fs.readFile(path.join(root,"dist/assets",n),"utf8")])));
for (const filename of chunks.filter(n=>n.endsWith(".css"))) if(!requireCss.has("/assets/"+filename)) html=html.replace("</head>",()=>"<style>"+extraCss.get(filename)+"</style></head>");
for (const m of [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)]) {
 const href=m[0].match(/href="([^"]+)"/)?.[1];
 if (href?.startsWith("/assets/")) html=html.replace(m[0],()=>"<style>"+requireCss.get(href)+"</style>");
}
async function cssMap(){const map=new Map(); for (const m of html.matchAll(/href="(\/assets\/[^"]+\.css)"/g)) map.set(m[1],await fs.readFile(path.join(root,"dist",m[1]),"utf8"));return map;}

// Preserve the old image path while giving social crawlers a content-specific URL.
const previewName=html.match(/og-studio-[a-f0-9]{12}\.png/)?.[0];
if(!previewName) throw new Error('Missing preview image metadata');
await fs.copyFile("dist/og-card.png","dist/"+previewName);

// Uploaded public artwork must also resolve from a file URL.
html=html.replaceAll('"/media/', '"./public/media/');
const openccNotices=(await fs.readFile("node_modules/opencc-js/LICENSE","utf8"))+"\n"+(await fs.readFile("node_modules/opencc-js/THIRD_PARTY_LICENSES.md","utf8"));
const fontNotices=await fs.readFile("public/font-licenses.txt","utf8");
const noticeComment="<!-- Third-party licenses\n"+(openccNotices+"\n"+fontNotices).replaceAll("--","- -")+"\n-->";
await fs.writeFile("dist/opencc-licenses.txt",openccNotices);
await fs.writeFile("Studio.html",noticeComment+html);
console.log("Created Studio.html — double-clickable local preview");
