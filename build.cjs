const fs=require("node:fs")
const read=f=>fs.readFileSync(f,"utf8")
const castImages={}
for(const name of fs.readdirSync('characters')){
 if(!/\.(png|jpg)$/.test(name)||['preview.png','cast-v02.png'].includes(name))continue
 const path='characters/'+name
 castImages[path]='data:image/'+(name.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path).toString('base64')
}
const html=read("index.html")
.replace('<script src="treasures.js">',()=>{
 const sheets=['treasures.png','treasures-2.png'].map(file=>'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
 return '<script>window.treasureSheets='+JSON.stringify(sheets)+'</script><script src="treasures.js">'
})
.replace('<script src="characters.js">',()=>'<script>window.castImages='+JSON.stringify(castImages)+'</script><script src="characters.js">')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read("style.css")+'</style>')
.replaceAll("art.svg","data:image/svg+xml;base64,"+fs.readFileSync("art.svg").toString("base64"))
.replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>"<script>"+read(f)+"</script>")
fs.writeFileSync("Yanhurat.html",html)
