;(()=>{
const host=document.getElementById('heroes')
const cast=[
['Айгуль','4 года','Два хвостика и яблоко','Прячет яблоко за щекой и спрашивает, куда оно пропало. Сама же первой начинает хихикать.','Подносит яблоко к щеке и лукаво наклоняет голову.','f5dfc7','ac472b','254a44','ffbd46'],
['Ильяс','5 лет','Тюбетейка и вертушка','Хочет узнать, где ночует ветер. Когда вертушка замирает, бежит ей навстречу.','Широко шагает, вытянув руку вперёд.','dcebea','ecad36','245953','be452b'],
['Лейсан','6 лет','Косички и ромашка','Умеет выслушать даже цветок. Уверена, что ромашки рассказывают сказки, если подойти совсем тихо.','Склоняет голову к цветку и замирает.','e5ecd2','285453','722e26','ffcf60'],
['Азамат','7 лет','Рыжая чёлка и кораблик','Строит флот из старых тетрадей. Каждый кораблик называет в честь одного из друзей.','Держит ладони лодочкой и прищуривает один глаз.','dfe9f3','fff0cd','25384c','a34b21'],
['Зухра','8 лет','Длинная коса и книга','Читает младшим вслух. Перед самой интересной страницей закрывает книгу и предлагает придумать конец.','Прижимает книгу к боку, другой рукой рисует в воздухе.','f3dfda','e9a43c','642b29','ffebaa'],
['Булат','9 лет','Зелёный камзол и курай','Подбирает на слух голоса птиц. Когда из кустов ему отвечает настоящий дрозд, сбивается и улыбается.','Чуть отставляет ногу и поворачивается на звук.','dce9df','f9e9c2','234c40','dba238']
]
const images=['characters/4.png','characters/5.png','characters/6.png','characters/7.png','characters/8.png','characters/9.png']
const series={
 garden:'01 · Алмағастар ултыртабыҙ',
 ski:'02 · Саңғыларым',
 marks:'03 · Билдәләр тураһында шиғырҙар',
 snow:'04 · Буранда · в работе',
 bird:'02 · Ситлектәге ҡоштар · остановлена'
}
const roles=[['bird'],['ski'],['garden'],['garden'],[],[]]
const heroes=cast.map(([name,age,detail,story,gesture,,...colors],i)=>({
 name,age,detail,story,gesture,colors,src:images[i],episodes:roles[i]
}))
heroes[1].winter='characters/ski.jpg'
function add(episode,name,age,src,detail,gesture,colors,position){
 heroes.push({episodes:[episode].flat(),name,age,src:'characters/'+src,detail,gesture,colors:colors.split(' '),position})
}
add('snow','Сәлимә','около 6 лет','salima.jpg','Героиня «Күстәнәс». Две косички, шубка с золотой вышивкой и новые красные туфельки.','После смешка опускает глаза, затем поднимает подбородок и выставляет носок туфельки.','165759 e7a42d c43c29')
add('garden','Бабушка с корзиной','взрослая','garden.jpg','Светлый платок с цветами, длинное платье и плетёная корзина.','Наклоняется к внуку и встречает его раскрытой ладонью.','f5d399 777150 843e24')
add('garden','Внук','ребёнок','garden.jpg','Мальчик у ограды в жёлтой рубашке и тёмной жилетке.','Подбегает к бабушке и в прыжке показывает ей цветы.','dda23b 5b4b2e 714630')
add('garden','Соловей','птица','nightingale.jpg','Светлая грудка и длинный каштановый хвост.','Тянется к свету на ветке цветущей яблони и поёт.','e5bf91 93552e 563623')
add('ski','Лыжница','подруга Ильяса','skier-red.png','Красная шубка с опушкой, две косы, синие лыжи.','Подаётся вперёд и выносит варежку к лицу.','a63e25 f6deb0 314b66')
add('ski','Лыжник','друг Ильяса','skier-blue.png','Синяя ушанка, зелёная куртка и красный шарф.','Низко пригибается и делает широкий скользящий шаг.','38465c 495033 9e4228')
add('bird','Попугай','птица','parrot.jpg','Жёлтая голова, зелёные крылья и оранжевые щёки.','Прислушивается и повторяет свист Айгуль.','ffde54 46b481 f79438')
const marks=[
 ['Берле','Единица','Манит поближе, щурится и доверительно делится секретом.','c294bd'],
 ['Икеле','Двойка','Сдерживает смешок и косится на Единицу.','eb884a'],
 ['Өслө','Тройка','Хвастливо поднимает подбородок, затем прячет его.','edaf36'],
 ['Дүртле','Четвёрка','Спокойно кивает перед ответом у доски.','64a9c2'],
 ['Бишле','Пятёрка','Широко открывает глаза и наклоняется к первой парте.','df492e']
]
marks.forEach(([name,label,gesture,color],i)=>add('marks',name,label,'marks.png','Живая отметка у доски · '+(i+1),gesture,color+' f9d49e 65412b',[0,12,46,87,100][i]))
const source=path=>window.castImages?.[path]||path
const download=(path,name)=>'<a href="'+source(path)+'" download="'+name+'.'+path.split('.').pop()+'">Скачать '+(path.endsWith('marks.png')?'общий лист':path.split('.').pop().toUpperCase())+' ↓</a>'
function card(h){
 const item=document.createElement('article')
 const pos=h.position===undefined?'':'style="object-fit:cover;object-position:'+h.position+'% center"'
 item.innerHTML=`<img loading="lazy" ${pos} alt="${h.name}" src="${source(h.src)}">
 <small>${h.episodes.map(id=>series[id]).join('<br>')||'Пока без серии'}</small>
 <h3>${h.name} <span>· ${h.age}</span></h3>
 <b>${h.detail}</b><p>${h.gesture}</p>
 ${h.story?'<details><summary>Характер</summary><p>'+h.story+'</p></details>':''}
 ${h.winter?'<details><summary>Зимний образ · лыжи</summary><img src="'+source(h.winter)+'" alt="Ильяс на лыжах">'+download(h.winter,'Ильяс зимой')+'</details>':''}
 <div class="tones">${h.colors.map(c=>'<code><i style="background:#'+c+'"></i>#'+c.toUpperCase()+'</code>').join('')}</div>
 ${download(h.src,h.name)}`
 return item
}
const design=document.querySelectorAll('main > section')[1]
const css=document.createElement('style')
css.textContent=`
.roster .cast{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,264px),1fr));gap:16px}
.roster article{padding:16px;display:flex;flex-direction:column;max-width:460px;min-width:0}
.roster article img{width:100%;height:265px;object-fit:contain;border-radius:12px;background:#f6f1e7}
.roster h3{margin:8px 0}.roster small{color:var(--red);margin-top:12px}
.roster h3 span,.roster article p,.roster article b,.roster a,.roster summary{font:15px/1.45 system-ui}
.roster article b{font-weight:600}.roster article p{margin:8px 0}
.roster .tones{margin-top:auto;display:flex;gap:8px;padding:16px 0;font-size:12px}
.roster i{display:block;height:16px;border-radius:4px}
.roster select,.roster input{width:auto;max-width:100%;padding:10px;border:1px solid #aac2b9;border-radius:12px;font:inherit;color:inherit;background:white}
.roster .tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:16px}
`
document.head.append(css)
for(const root of [host,design]){
 if(!root)continue
 const panel=document.createElement('div')
 panel.className='roster'
 panel.innerHTML=(root===host?'<h1>Герои</h1>':'<h2>Персонажи</h2>')+
 '<p>Начните подбор с действия героя. Сравните жест, силуэт и палитру. У знакомого героя можно сменить костюм для новой сцены.</p>'+
 '<div class="tools"><input type="search" aria-label="Поиск персонажа" placeholder="Имя, жест или деталь"><select aria-label="Серия"><option value="">Все серии</option>'+
 Object.entries(series).map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+
 '<option value="reserve">Пока без серии</option></select><output></output></div><div class="cast"></div>'
 root.append(panel)
 const search=panel.querySelector('input'),filter=panel.querySelector('select')
 function draw(){
  const q=search.value.trim().toLowerCase()
  const matches=heroes.filter(h=>(!filter.value||(filter.value==='reserve'?!h.episodes.length:h.episodes.includes(filter.value)))&&
   [h.name,h.age,h.detail,h.gesture,h.story,...h.episodes.map(id=>series[id]),h.winter&&'зима лыжи'].join(' ').toLowerCase().includes(q))
  panel.querySelector('output').textContent=matches.length?'Найдено '+matches.length+' из '+heroes.length:'Нет совпадений'
  panel.querySelector('.cast').replaceChildren(...matches.map(card))
 }
 search.oninput=filter.onchange=draw
 draw()
}
})()
