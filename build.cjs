const fs=require("node:fs")
const read=f=>fs.readFileSync(f,"utf8")
const castImages={}
for(const name of fs.readdirSync('characters')){
 if(!/\.(png|jpg)$/.test(name)||['preview.png','cast-v02.png'].includes(name))continue
 const path='characters/'+name
 castImages[path]='data:image/'+(name.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path).toString('base64')
}
const html=read("index.html")
.replace('<script src="treasures.js">',()=>'<script>window.treasureSheet="data:image/png;base64,'+fs.readFileSync("treasures.png").toString("base64")+'"</script><script src="treasures.js">')
.replace('<script src="characters.js">',()=>'<script>window.castImages='+JSON.stringify(castImages)+'</script><script src="characters.js">')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read("style.css")+'</style>')
.replaceAll("art.svg","data:image/svg+xml;base64,"+fs.readFileSync("art.svg").toString("base64"))
.replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>"<script>"+read(f)+"</script>")
fs.writeFileSync("Yanhurat.html",html)
