const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const palette={'Хвоя':'#193f38','Бумага':'#fbfaf4','Кирпич':'#b54428','Солнце':'#f8bc50','Река':'#82b8b2','Луг':'#759445'}
$('#colors').innerHTML=Object.entries(palette).map(([n,c])=>'<article><b style="background:'+c+'"></b>'+n+' · '+c+'</article>').join('')
const motifs={
apple:['#f7e7d6','<path fill="#d45130" d="M40 30C4 18 17 74 40 64C65 74 76 18 40 30"/><path d="M40 34L36 16" stroke="#613b2b" stroke-width="4"/><path fill="#447451" d="M39 26Q42 8 61 14Q57 28 39 26"/><ellipse cx="27" cy="39" rx="3" ry="5" fill="#ffc985"/>'],
book:['#deeee9','<path fill="#28706a" d="M12 23L40 30L68 23V59L40 65L12 59Z"/><path fill="#fffae5" d="M17 18Q34 17 40 26Q50 16 63 18V53Q48 52 40 61Q33 52 17 53Z"/><path stroke="#b88e56" stroke-width="2" d="M40 26V59"/><path fill="#d7512c" d="M49 20L55 18V40L52 37L49 42Z"/>'],
sun:['#fff0cc','<path fill="#e69029" d="M40 7L47 20L59 14L60 28L73 31L63 41L72 51L58 53L57 67L46 60L39 74L32 60L20 66L20 53L7 49L17 39L8 29L22 27L23 13L34 20Z"/><circle cx="40" cy="40" r="19" fill="#ffca53"/><path d="M30 37h4m12 0h4m-15 9q5 6 10 0" fill="none" stroke="#7d391b" stroke-width="3"/>'],
tree:['#e4eddd','<path fill="#306455" d="M36 67V58H14L29 41H20L33 27H26L40 9L55 27H48L61 41H52L67 58H44V67Z"/>'],
letter:['#f9e3ce','<path fill="#da6439" d="M11 22H69V59H11Z"/><path fill="#ffc877" d="M11 22L40 45L69 22"/><circle cx="40" cy="44" r="6" fill="#97391c"/>'],
flower:['#f7e5df','<path stroke="#396441" stroke-width="4" d="M40 32V68"/><path fill="#658538" d="M40 61Q22 65 21 47Q35 48 40 61M40 57Q45 40 62 44Q56 60 40 57"/><g fill="#dd5834"><ellipse cx="40" cy="29" rx="10" ry="21"/><ellipse cx="40" cy="29" rx="21" ry="10"/></g><circle cx="40" cy="29" r="7" fill="#ffd270"/>']}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 80 80"><circle cx="40" cy="40" r="40" fill="'+motifs[k][0]+'"/>'+motifs[k][1]+'</svg>'
const mark=b=>'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="'+(b?'currentColor':'none')+'" d="M4 2H16V18L10 14L4 18Z"/></svg>'
let fav=new Set(),only=false,mode=0
try{fav=new Set(JSON.parse(localStorage.getItem('vakhitova')||'[]'))}catch{}
const link=k=>'<a target="_blank" rel="noopener" href="'+sources[k][1]+'">'+sources[k][0]+' ↗</a>'
$('#links').innerHTML=Object.keys(sources).map(k=>link(k)+'<small>'+records.filter(r=>r[5].includes(k)).map(r=>r[0]+(r[3]?' · '+r[3]:'')).join(' · ')+'</small>').join('')
const tag=r=>'<span class="tag '+(r[3]?'warm':'')+'">'+r[2]+'</span>'
$('#examples').innerHTML=tag(records[0])+' '+tag(records.at(-1))
const key=r=>r[0]+(r[3]?' · '+r[3]:'')
const family=new Map()
for(const r of records){
 try{const t=localStorage.getItem('text:'+key(r));if(t)family.set(key(r),t)}catch{}
}
if(![...fav].some(t=>t.includes(' · '))){
 try{
 if(!localStorage.getItem('vakhitova.v2')){
 if(fav.delete('Ёлочка-иголочка'))fav.add('Шыршы. Йәшел энәле · 1970')
 for(const r of records.filter(r=>r[3]&&r[3]<2012))if(fav.delete(r[0]))fav.add(key(r))
 localStorage.setItem('vakhitova',JSON.stringify([...fav]))
 localStorage.setItem('vakhitova.v2','1')
 }
 }catch{}
}
const inPage=r=>family.has(key(r))||!!r[7].offline
const status=r=>r[7].verify?'Текст · нужна сверка':family.has(key(r))?'Семейный текст':r[3]?r[3]+' · Уфа':r[5].includes('dict')?'Цитата · нужна сверка':r[7].complete?'Целиком · офлайн':r[7].offline?'Отрывок · офлайн':r[7].tentative?(r[7].read?'Цитата · нужна сверка':'Авторство уточняется'):r[7].read?'Текст · PDF':'Только описание'
const dialog=$('dialog')
function details(i){
 dialog.classList.remove('wide');const r=records[i],m=r[7],id=key(r),text=family.get(id)||m.offline
 const related=records.filter(x=>r[3]?x[7].years?.includes(r[3]):x[3]&&m.years?.includes(x[3]))
 const year=r[3]||m.years?.[0]
 const archive=r[3]?'<p>Печатный экземпляр · '+m.pages+' стр. по каталогу<br>'+(year===1962?'Отдел башкирской литературы и краеведения':'Центр детского чтения')+' · шифр '+m.shelf+'</p><p>Скан книги пока не найден.</p>':''
 const items=related.map(x=>'<button data-go="'+records.indexOf(x)+'">'+key(x)+' →</button>').join('')
 $('#detail').innerHTML=tag(r)+'<h2 lang="ba">'+id+'</h2>'+r[1]+
 (text||m.quote?'<p class="over">'+(family.has(id)?'Семейный текст':m.offline?m.note:'Цитата на башкирском')+'</p><blockquote lang="ba"></blockquote>':'')+
 (m.pdf?'<a class="read" href="'+m.pdf+'" target="_blank" rel="noopener">Открыть PDF с компьютера</a>':m.read?'<a class="read" target="_blank" rel="noopener" href="'+sources[m.read][1]+'">'+(m.part?'Открыть отрывок · PDF, стр. 77':m.read==='c14'?'Открыть стихотворение · PDF, стр. 72':'Читать в подборке ↗')+'</a>':'')+
 (m.verify?'<p>'+m.verify+'</p>':'')+(r[4]?'<p>'+r[4]+'</p>':'')+archive+
 (items?'<h3>'+(r[3]?'Из содержания':'В сборниках')+'</h3>'+items:'')+
 '<details><summary>Семейный архив · '+(text?'изменить':'добавить')+' текст</summary><p>Вставьте текст или выберите TXT в кодировке UTF-8. Сохранённая копия доступна в этом браузере для этого файла. Храните оригинал отдельно.</p><input type="file" accept=".txt,text/plain" aria-label="Загрузить TXT"><textarea lang="ba" aria-label="Текст произведения" rows="8"></textarea><button class="save">Сохранить текст</button><span role="status"></span></details>'+
 (year?'<p>Поиск в каталоге по автору «'+(year===1962?'Вәхитова, Әлфинур':'Вахитова, Альфинур')+'».</p>':'')+
 r[5].filter(k=>m.pdf||k!==m.read).map(link).join('')
 if(text||m.quote)$('#detail blockquote').textContent=text||m.quote
 if(text){
 const dl=document.createElement('button')
 dl.textContent='Скачать текст · TXT'
 dl.onclick=()=>{
 const a=document.createElement('a')
 a.download=id.replace(/[?*:<>|]/g,'')+'.txt'
 a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 $('#detail blockquote').after(dl)
 }
 if(m.pdf){
 const reader=document.createElement('details')
 reader.className='viewer'
 reader.innerHTML='<summary>Показать страницу из PDF</summary>'
 reader.ontoggle=()=>{
 dialog.classList.toggle('wide',reader.open)
 if(reader.open&&!reader.querySelector('iframe')){
 const frame=document.createElement('iframe')
 frame.title=r[0]
 frame.src=m.pdf
 reader.append(frame)
 frame.scrollIntoView({block:'nearest'})
 }
 }
 $('#detail .read').after(reader)
 }
 const field=$('#detail textarea'),msg=$('#detail span[role]')
 field.value=family.get(id)||''
 $('#detail input').onchange=async e=>{let file=e.target.files[0];if(file)field.value=await file.text()}
 $('.save').onclick=()=>{
 const t=field.value.trim()
 if(!t){msg.textContent='Сначала добавьте текст.';return}
 try{localStorage.setItem('text:'+id,t)}catch{msg.textContent='Не удалось сохранить. Проверьте доступ к хранилищу браузера.';return}
 family.set(id,t);render();dialog.close();showPage(i)
 }
 all('[data-go]').forEach(el=>el.onclick=()=>details(+el.dataset.go))
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
const normalize=t=>t.toLowerCase().replaceAll('ё','е').replace(/[.,!?—-]/g,' ').replace(/\s+/g,' ').trim()
function render(){
 updateShelf()
 $('#saved').innerHTML=mark(only)+' Закладки · '+fav.size
 $('#saved').classList.toggle('on',only)
 $('#saved').setAttribute('aria-pressed',only)
 const q=normalize($('input').value.trim())
 renderQuotes(q)
 const ids=records.map((_,i)=>i).filter(i=>{
 let r=records[i],m=r[7]
 return (!only||fav.has(key(r)))&&[true,/стих/i.test(r[2]),/Сказк|сказк|Рассказ/.test(r[2]),!!r[3],inPage(r),family.has(key(r))||!!m.scans][mode]&&normalize([...r.slice(0,5),m.offline||m.quote,...(m.years||[]),family.get(key(r))].join(' ')).includes(q)
 })
 $('#list').innerHTML=[0,1].map(g=>{
 let group=ids.filter(i=>+!!records[i][3]===g)
 return group.length?'<h2>'+['Произведения','Книги'][g]+' <small> · '+group.length+'</small></h2><div class="grid">'+group.map(i=>{
 let r=records[i],b=fav.has(key(r)),m=r[7]
 return `<article class="card" data-id="${i}"><div class="heading">${tag(r)}<button class="mark" aria-pressed="${b}" aria-label="Закладка · ${key(r)}">${mark(b)}</button></div><div class="row">${icon(r[6])}<div><h3 lang="ba">${r[0]}</h3><div class="sub">${r[1]||m.years?.join(' · ')||''}</div></div></div>${m.quote?'<div class="snippet" lang="ba">'+m.quote+'</div>':''}<div class="heading bottom"><small>${status(r)}</small><button aria-label="Подробнее · ${key(r)}">${inPage(r)?'Читать':m.quote?'Цитата':'Подробнее'} →</button></div></article>`
 }).join('')+'</div>':''
 }).join('')||(dictionaryPane.innerHTML?'':'<p>'+(only&&!fav.size?'Закладок пока нет. Нажмите значок на карточке.':mode===5&&!family.size?'Откройте карточку произведения и добавьте текст в разделе «Семейный архив».':'Совпадений нет. Измените запрос или фильтр.')+'</p>')
}
$('#list').onclick=e=>{
 let a=e.target.closest('article')
 if(!a)return
 let i=+a.dataset.id,t=key(records[i])
 if(!e.target.closest('.mark'))return inPage(records[i])?showPage(i):details(i)
 fav.has(t)?fav.delete(t):fav.add(t)
 try{localStorage.setItem('vakhitova',JSON.stringify([...fav]))}catch{}
 render()
}
function tab(i){all('section').forEach((el,j)=>el.hidden=i!==j);all('nav button').forEach((el,j)=>el.classList.toggle('on',i===j&&!only))}
all('nav button').forEach((el,i)=>el.onclick=()=>{only=false;tab(i);render()})
$('#filters').innerHTML=['Все','Стихи','Проза и сказки','Книги','Читать здесь','Семейный архив'].map(x=>'<button>'+x+'</button>').join('')
function filter(i){mode=i;all('#filters button').forEach((el,j)=>{el.classList.toggle('on',i===j);el.setAttribute('aria-pressed',i===j)});render()}
all('#filters button').forEach((el,i)=>el.onclick=()=>filter(i))
$('#saved').onclick=()=>{only=!only;tab(0);$('input').value='';filter(0)}
$('input').oninput=render

let reading=-1
const paper=$('#page')
const dictionaryPane=document.createElement('div')
dictionaryPane.id='dictionary'
$('#list').after(dictionaryPane)
function renderQuotes(q){
 const hits=dictionaryQuotes.filter(([n,w,t])=>normalize(w+' '+n+' '+t+' һүҙлек словарь').includes(q))
 dictionaryPane.innerHTML=''
 if(!hits.length||only||![0,4].includes(mode))return
 dictionaryPane.innerHTML='<h2>Цитаты из словаря <small> · '+hits.length+'</small></h2><p>«Башҡорт теленең һүҙлеге», том I. В примерах указано «Ә. Вахитова». Заголовки ниже — словарные статьи. Названия произведений в словаре не приведены.</p><div class="grid">'+hits.map(([n,w,t])=>'<article><h3 lang="ba">'+w+'</h3><blockquote lang="ba">'+t+'</blockquote><a href="library/pdf/dictionary-1.pdf#page='+n+'" target="_blank" rel="noopener">PDF на компьютере · стр. '+n+'</a></article>').join('')+'</div>'
}
function updateShelf(){
 $('#shelf').innerHTML=records.map((r,i)=>inPage(r)&&(!r[5].includes('dict')||family.has(key(r)))?'<button lang="ba" data-read="'+i+'" aria-pressed="'+(reading===i)+'">'+key(r)+(r[5].includes('dict')&&!family.has(key(r))?' (?)':'')+'</button>':'').join('')
}
function closePage(){
 reading=-1
 paper.replaceChildren()
 paper.hidden=true
 updateShelf()
}
$('#shelf').onclick=e=>{
 const b=e.target.closest('[data-read]')
 if(b)showPage(+b.dataset.read)
}
function showPage(i){
 const r=records[i],m=r[7],saved=family.get(key(r)),text=saved||m.offline
 if(!inPage(r))return details(i)
 reading=i
 updateShelf()
 paper.hidden=false
 paper.innerHTML='<div class="pagehead"><div><h2 lang="ba">'+key(r)+'</h2><small></small></div><div class="controls"><button id="info">О произведении</button><button id="closePage" aria-label="Закрыть чтение">×</button></div></div><div class="document"></div>'
 $('#closePage').onclick=closePage
 $('#info').onclick=()=>details(i)
 const target=$('#page .document')
 if(m.verify){
 const note=document.createElement('p')
 note.textContent=m.verify
 target.before(note)
 }
 if(text){
 $('#page small').textContent=saved?'Семейный архив · доступно без интернета в этом браузере':m.note+' · офлайн'
 const body=document.createElement('div')
 body.lang='ba'
 body.className='manuscript'+(m.part?' prose':'')
 body.textContent=text
 target.append(body)
 if(m.scans){
 const gallery=document.createElement('div')
 for(const path of m.scans){
 const img=new Image()
 img.alt='Страница из семейного экземпляра · '+r[0]
 img.onload=()=>{
  target.classList.add('facsimile')
  if(!gallery.parentNode)target.append(gallery)
  zoom.hidden=img.hidden=false
 }
 const zoom=document.createElement('button')
 zoom.hidden=img.hidden=true
 zoom.textContent='Увеличить оригинал'
 zoom.onclick=()=>{zoom.textContent=gallery.classList.toggle('zoomed')?'Уменьшить оригинал':'Увеличить оригинал'}
 gallery.append(zoom,img)
 img.src=path
 }
 }
 let size=22
 for(let change of [-2,2]){
 const button=document.createElement('button')
 button.textContent=change<0?'А−':'А+'
 button.ariaLabel=change<0?'Уменьшить шрифт':'Увеличить шрифт'
 button.onclick=()=>body.style.fontSize=(size=Math.min(36,Math.max(16,size+change)))+'px'
 $('.controls').insertBefore(button,$('#info'))
 }
 }
 if(m.pdf){
 const original=document.createElement('details')
 original.className='online-source'
 original.innerHTML='<summary>Сверить со страницей · локальный PDF</summary>'
 original.ontoggle=()=>{
 if(!original.open||original.querySelector('iframe'))return
 const frame=document.createElement('iframe')
 frame.title=r[0]
 frame.src=m.pdf+'&view=FitH&toolbar=1'
 original.append(frame)
 frame.scrollIntoView({block:'nearest'})
 }
 target.append(original)
 }
 $('#reading').scrollIntoView({block:'start'})
}
$('#saved').addEventListener('click',closePage)
$('#filters').addEventListener('click',closePage)
$('input').addEventListener('input',closePage)
filter(0)

$('#toDictionary').onclick=()=>{only=false;tab(0);$('input').value='';filter(0);closePage();dictionaryPane.scrollIntoView({block:'start'})}
