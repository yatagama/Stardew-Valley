/* Раздел «Карта»: интерактивная карта в игровом виде. Зависимости: window.WIKI */
(function(){
"use strict";
var W = window.WIKI;
if(!W) return;

var IMG = { valley: 'img/valley.png', island: 'img/island.png' };
var NAT = { valley: [1232, 752], island: [1232, 752] };
var CATS = [
  { id:'houses', name:'Дома жителей' },
  { id:'shops',  name:'Магазины' },
  { id:'spots',  name:'Локации' },
  { id:'fish',   name:'Рыбалка' },
  { id:'forage', name:'Собирательство' }
];

var root = document.getElementById('v-map');
if(!root) return;
var $ = function(s){ return root.querySelector(s); };

root.innerHTML =
 '<div class="wrap">' +
  '<header><h1>Интерактивная карта долины</h1>' +
  '<p>Карта как в самой игре: водите мышью с зажатой кнопкой, крутите колесо для приближения или пользуйтесь кнопками «+», «−» и «во весь экран» в углу карты. Нажимайте на маркеры, чтобы увидеть информацию из вики: кто живёт в доме, часы работы магазинов, рыба в водоёмах и что где собирать.</p></header>' +
  '<div class="map-tools">' +
   '<div class="mtabs" role="tablist" aria-label="Карта">' +
    '<button id="t-valley" aria-pressed="true">Долина Стардью</button>' +
    '<button id="t-island" aria-pressed="false">Имбирный остров</button></div>' +
   '<div class="chips" id="cat-chips"></div>' +
   '<div class="map-search"><input id="mapq" type="text" placeholder="Поиск: Пьер, шахты, форель…" aria-label="Поиск по карте"></div>' +
  '</div>' +
  '<div class="mapframe"><div class="mapstage" id="mapstage">' +
    '<div class="maplayer" id="maplayer"><img class="mapimg" id="mapimg" alt="Карта Stardew Valley" draggable="false"></div>' +
    '<div class="zoombar"><button id="zin" aria-label="Приблизить" title="Приблизить">+</button><button id="zout" aria-label="Отдалить" title="Отдалить">−</button><button id="zfit" aria-label="Показать всю карту" title="Показать всю карту">⤢</button><button id="zfull" aria-label="Открыть карту во весь экран" title="Во весь экран">⛶</button></div>' +
    '<div class="mappop" id="mappop" hidden></div>' +
  '</div></div>' +
 '</div>';

var stage = $('#mapstage'), layer = $('#maplayer'), img = $('#mapimg');
var frame = stage.parentElement;   /* .mapframe — растягивается на весь экран */
var pop = $('#mappop');
var cur = 'valley';
var scale = 1, tx = 0, ty = 0;
var activeCats = {}; CATS.forEach(function(c){ activeCats[c.id] = true; });
var query = '';
var markers = [];   // {el, data}
var VIL = {}; W.villagers.forEach(function(v){ VIL[v.id] = v; });

/* --- chips --- */
var chipsBox = $('#cat-chips');
CATS.forEach(function(c){
  var b = document.createElement('button');
  b.className = 'chip'; b.type = 'button'; b.textContent = c.name;
  b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', function(){
    activeCats[c.id] = !activeCats[c.id];
    b.setAttribute('aria-pressed', String(activeCats[c.id]));
    applyFilters();
  });
  chipsBox.appendChild(b);
});

/* --- marker DOM --- */
function mkEl(m){
  var el = document.createElement('div');
  var cat = m.t === 'npc' ? 'houses' : (m.t === 'shop' ? 'shops' : (m.t === 'loc' ? 'spots' : m.t));
  el.className = 'mk';
  el.dataset.cat = cat;
  el.dataset.name = (m.n + ' ' + (m.id && VIL[m.id] ? VIL[m.id].name : '')).toLowerCase();
  var bub = document.createElement('div'); bub.className = 'bub';
  if(m.t === 'npc'){
    var im = document.createElement('img');
    im.src = 'img/portraits/' + m.id + '.png'; im.alt = VIL[m.id] ? VIL[m.id].name : '';
    bub.appendChild(im);
    var lb = document.createElement('div'); lb.className = 'lbl'; lb.textContent = VIL[m.id] ? VIL[m.id].name : '';
    bub.appendChild(lb);
  } else {
    var d = document.createElement('div');
    d.className = 'dot ' + (m.t === 'shop' ? 'shop' : m.t === 'loc' ? 'loc' : m.t === 'fish' ? 'fish' : 'forage');
    d.textContent = m.t === 'shop' ? 'М' : m.t === 'loc' ? 'Л' : m.t === 'fish' ? 'Р' : 'С';
    bub.appendChild(d);
    var lb2 = document.createElement('div'); lb2.className = 'lbl'; lb2.textContent = m.n;
    bub.appendChild(lb2);
  }
  el.appendChild(bub);
  el.style.left = m.x + 'px';
  el.style.top = m.y + 'px';
  el.title = (m.t === 'npc' && VIL[m.id]) ? VIL[m.id].name : m.n;
  el.addEventListener('click', function(e){
    e.stopPropagation();
    if(clickSup) return;   /* это было перетаскивание карты, а не клик */
    showPop(m, el);
  });
  return el;
}

function loadMap(kind){
  cur = kind;
  $('#t-valley').setAttribute('aria-pressed', String(kind === 'valley'));
  $('#t-island').setAttribute('aria-pressed', String(kind === 'island'));
  img.src = IMG[kind];
  layer.querySelectorAll('.mk').forEach(function(el){ el.remove(); });
  markers = [];
  var list = kind === 'valley' ? W.valley : W.island;
  list.forEach(function(m){
    var el = mkEl(m);
    layer.appendChild(el);
    markers.push({ el: el, m: m, bub: el.firstChild, w: 0, h: 0, _ox: 0, _oy: 0 });
  });
  lastScale = -1;   /* новая карта — разводку пересчитать обязательно */
  fit();
  hidePop();
}

/* --- pan & zoom --- */
var lastScale = -1;
function apply(){
  layer.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  /* маркеры держим почти константного размера на экране: при приближении
     они «разъезжаются» по карте, а не растут и не налезают друг на друга */
  layer.style.setProperty('--mkz', Math.max(0.34, Math.min(1.18, 1 / scale)).toFixed(3));
  /* разводка пересчитывается только при изменении масштаба:
     панорамирование и клики маркеры с места не сдвигают */
  if(Math.abs(scale - lastScale) > 1e-4){ declutter(); lastScale = scale; }
}

/* --- разводка маркеров, чтобы они не накладывались --- */
var selMk = null;                      /* выбранный маркер остаётся на своём месте */
var SPIR = [[0,-1],[-0.71,-0.71],[0.71,-0.71],[-1,0],[1,0],[-0.71,0.71],[0.71,0.71],[0,1]];

function rectsOverlap(a, b){
  return a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
}
function mkRect(o, dx, dy){
  var ax = o.m.x * scale + tx, ay = o.m.y * scale + ty;
  return { x1: ax + dx - o.w / 2, y1: ay + dy - o.h, x2: ax + dx + o.w / 2, y2: ay + dy };
}
/* размер пузыря на экране (аналитически, без reflow): всё внутри .bub
   масштабируется как scale * --mkz = S */
function mkSize(o, labelsOn){
  var S = scale * Math.max(0.34, Math.min(1.18, 1 / scale));
  var isNpc = o.m.t === 'npc';
  var base = (isNpc ? 40 : 32) * S;
  var name = isNpc ? (VIL[o.m.id] ? VIL[o.m.id].name : '') : o.m.n;
  if(!labelsOn && o !== selMk || !name) return { w: base + 8, h: base + 8 };
  var lw = Math.min(170, name.length * 6.6 * S + 10);
  return { w: Math.max(base + 8, lw), h: base + 20 * S + 8 };
}
function declutter(){
  var labelsOn = scale >= 0.62;
  layer.classList.toggle('nolabels', !labelsOn);

  var visible = markers.filter(function(o){
    return activeCats[o.el.dataset.cat] &&
           (!query || o.el.dataset.name.indexOf(query) !== -1);
  });
  visible.forEach(function(o){
    var s = mkSize(o, labelsOn); o.w = s.w; o.h = s.h;
  });

  var placed = [];
  var order = visible.slice().sort(function(a, b){
    if(a === selMk) return -1;
    if(b === selMk) return 1;
    return (a.m.y - b.m.y) || (a.m.x - b.m.x);
  });
  var STEP = 17, RINGS = 6;
  order.forEach(function(o, i){
    var found = null;
    if(o !== selMk){
      /* проверяем точку якоря, затем раскручиваем спираль */
      for(var ring = 0; ring <= RINGS && !found; ring++){
        for(var k = 0; k < (ring ? SPIR.length : 1) && !found; k++){
          var dir = ring ? SPIR[k] : [0, 0];
          var dx = dir[0] * STEP * ring, dy = dir[1] * STEP * ring;
          var cand = mkRect(o, dx, dy);
          /* границы — в координатах карты (без tx/ty): раскладка не зависит
             от того, куда сдвинута карта, и не «плавает» при перетаскивании */
          var mpx = o.m.x + dx / scale, mpy = o.m.y + dy / scale;
          var ok = mpx > 10 && mpy > 16 && mpx < NAT[cur][0] - 10 && mpy < NAT[cur][1] - 16;
          for(var j = 0; ok && j < placed.length; j++){
            if(rectsOverlap(cand, placed[j])) ok = false;
          }
          if(ok) found = [dx, dy];
        }
      }
    }
    var dx = found ? found[0] : 0, dy = found ? found[1] : 0;
    o._ox = dx; o._oy = dy; o.m._ox = dx; o.m._oy = dy;
    /* если свободного места нет совсем — прячем подпись, чтобы не читалась через соседей */
    o.el.classList.toggle('nolbl', !found && o !== selMk);
    o.el.style.setProperty('--ox', (dx / scale).toFixed(1) + 'px');
    o.el.style.setProperty('--oy', (dy / scale).toFixed(1) + 'px');
    o.el.style.zIndex = o === selMk ? 60 : (found ? 10 + (i % 20) : 5);
    if(found || o === selMk) placed.push(mkRect(o, dx, dy));
  });
}
function fit(){
  var r = stage.getBoundingClientRect();
  if(r.width < 10 || r.height < 10) return;
  var nw = NAT[cur][0], nh = NAT[cur][1];
  scale = Math.min(r.width / nw, r.height / nh);
  tx = (r.width - nw * scale) / 2;
  ty = (r.height - nh * scale) / 2;
  apply();
}
function zoomAt(cx, cy, f){
  var ns = Math.min(6, Math.max(0.2, scale * f));
  f = ns / scale;
  tx = cx - (cx - tx) * f;
  ty = cy - (cy - ty) * f;
  scale = ns;
  apply();
}
$('#zin').addEventListener('click', function(){ var r = stage.getBoundingClientRect(); zoomAt(r.width/2, r.height/2, 1.3); });
$('#zout').addEventListener('click', function(){ var r = stage.getBoundingClientRect(); zoomAt(r.width/2, r.height/2, 1/1.3); });
$('#zfit').addEventListener('click', fit);
/* зум колесом мыши — фокус в позиции курсора */
stage.addEventListener('wheel', function(e){
  e.preventDefault();
  var r = stage.getBoundingClientRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.18 : 1 / 1.18);
}, {passive: false});

/* --- fullscreen --- */
function isFs(){
  return document.fullscreenElement === frame || document.webkitFullscreenElement === frame ||
         frame.classList.contains('fs-fake');
}
function fitSoon(){ setTimeout(fit, 60); setTimeout(fit, 260); }
function setFsBtn(){
  var b = $('#zfull');
  b.classList.toggle('on', isFs());
  b.title = isFs() ? 'Выйти из полноэкранного режима' : 'Во весь экран';
  b.setAttribute('aria-label', b.title);
}
function toggleFs(){
  if(isFs()){
    if(document.fullscreenElement || document.webkitFullscreenElement){
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
    frame.classList.remove('fs-fake');
    fitSoon();
  } else {
    hidePop();
    if(frame.requestFullscreen){
      var p = frame.requestFullscreen();
      if(p && p.catch) p.catch(function(){ frame.classList.add('fs-fake'); fitSoon(); });
    } else if(frame.webkitRequestFullscreen){
      frame.webkitRequestFullscreen();
    } else {
      frame.classList.add('fs-fake');
      fitSoon();
    }
  }
  setTimeout(setFsBtn, 120);
}
$('#zfull').addEventListener('click', toggleFs);
document.addEventListener('fullscreenchange', function(){ setFsBtn(); fitSoon(); });
document.addEventListener('webkitfullscreenchange', function(){ setFsBtn(); fitSoon(); });
addEventListener('keydown', function(e){
  if(e.key === 'Escape' && frame.classList.contains('fs-fake')){ frame.classList.remove('fs-fake'); setFsBtn(); fitSoon(); }
});

var drag = null;
var clickSup = false;   /* подавить клик по маркеру сразу после перетаскивания карты */
stage.addEventListener('pointerdown', function(e){
  if(e.button !== 0) return;
  /* кнопки зума/фуллскрина и попап должны работать обычным кликом */
  if(e.target.closest && e.target.closest('.zoombar, .mappop')) return;
  drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, id: e.pointerId, moved: false };
});
stage.addEventListener('pointermove', function(e){
  if(!drag) return;
  if(!drag.moved){
    if(Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 4) return;
    drag.moved = true;   /* это перетаскивание, а не клик */
    try{ stage.setPointerCapture(drag.id); }catch(err){}
    stage.classList.add('dragging');
  }
  tx = drag.tx + (e.clientX - drag.x);
  ty = drag.ty + (e.clientY - drag.y);
  apply();
});
stage.addEventListener('pointerup', function(e){
  if(drag && drag.moved){
    try{ stage.releasePointerCapture(drag.id); }catch(err){}
    clickSup = true;
    setTimeout(function(){ clickSup = false; }, 80);
  }
  drag = null; stage.classList.remove('dragging');
});
stage.addEventListener('pointercancel', function(){ drag = null; stage.classList.remove('dragging'); });
stage.addEventListener('click', function(){ hidePop(); });

/* --- popup --- */
function hidePop(){
  pop.hidden = true;
  if(selMk){ selMk.el.classList.remove('sel'); selMk.el.style.zIndex = 10; selMk = null; }
}
function seasonName(i){ return ['весне','лету','осени','зиме'][i]; }
function seasonFull(i){ return ['Весна','Лето','Осень','Зима'][i]; }
function seasonGen(i){ return ['весны','лета','осени','зимы'][i]; }

function showPop(m, el){
  var rec = null;
  markers.forEach(function(o){ if(o.el === el) rec = o; });
  if(selMk && selMk !== rec) selMk.el.classList.remove('sel');
  selMk = rec;
  if(rec){ rec.el.classList.add('sel'); rec.el.style.zIndex = 60; }
  /* разводку не пересчитываем: открытие попапа не должно сдвигать маркеры */
  var h = '';
  var close = '<button class="x" type="button" aria-label="Закрыть">×</button>';
  if(m.t === 'npc'){
    var v = VIL[m.id];
    var bd = (window.SVH && window.SVH.bdgifts && window.SVH.bdgifts[m.id]) || [];
    h = close + '<div class="pcard"><div class="foto"><img src="img/portraits/' + m.id + '.png" alt="' + v.name + '"></div>' +
      '<div><h3>' + v.name + '</h3><div class="sub">' + (m.n) + '</div>' +
      '<div class="row"><b>День рождения:</b> ' + (v.bd != null ? v.bd + ' ' + seasonGen(v.bs) : '—') + (v.mar ? ' · <b>брак</b>' : '') + '</div>' +
      (v.home ? '<div class="row"><b>Проживает:</b> ' + v.home + '</div>' : '') +
      (v.family && v.family.length ? '<div class="row"><b>Семья:</b> ' + v.family.join(', ') + '</div>' : '') +
      '</div></div>' +
      '<div class="row" style="margin-top:.4rem">' + v.about + '</div>' +
      (bd.length ? '<div class="row"><b>На день рождения:</b> подарок в этот день даёт ×8 к дружбе (любимый — +640 очков)</div>' +
      '<div class="gifts bdgifts">' +
      bd.map(function(x){ return '<span class="gift bday" title="' + x.t + '">' + x.g + '</span>'; }).join('') + '</div>' : '') +
      '<div class="row" style="margin-top:.4rem"><b>Любимые подарки:</b></div><div class="gifts">' +
      v.loves.map(function(g){ return '<span class="gift">' + g + '</span>'; }).join('') + '</div>' +
      '<a class="go" href="#wiki" data-villager="' + m.id + '">Открыть в разделе «Вики»</a>';
  } else if(m.t === 'shop'){
    h = close + '<h3>' + m.n + '</h3><div class="sub">Магазин</div>' +
      '<div class="row"><b>Часы работы:</b> ' + m.h + '</div>' +
      (m.c ? '<div class="row"><b>Выходной:</b> ' + m.c + '</div>' : '') +
      (m.who ? '<div class="row"><b>Владелец:</b> ' + m.who + '</div>' : '') +
      '<div class="row" style="margin-top:.35rem">' + m.d + '</div>';
  } else if(m.t === 'loc'){
    h = close + '<h3>' + m.n + '</h3><div class="sub">Локация</div>' +
      '<div class="row">' + m.d + '</div>';
  } else if(m.t === 'fish'){
    var fl = W.fishzones[m.z] || [];
    h = close + '<h3>' + m.n + '</h3><div class="sub">Рыбалка</div>' +
      '<div class="row"><b>Ловится:</b> ' + fl.length + ' видов</div><div class="gifts">' +
      fl.map(function(f){ return '<span class="gift">' + f + '</span>'; }).join('') + '</div>' +
      '<a class="go" href="#fish">Открыть раздел «Рыба»</a>';
  } else if(m.t === 'forage'){
    var fr = W.forage[m.r] || {};
    h = close + '<h3>' + m.n + '</h3><div class="sub">Собирательство</div>';
    ['Весна','Лето','Осень','Зима'].forEach(function(s){
      if(fr[s]) h += '<div class="row"><b>' + s + ':</b> ' + fr[s].join(', ') + '</div>';
    });
    h += '<a class="go" href="#wiki" data-wtab="forage">Интерактивный раздел «Собирательство»</a>';
  }
  pop.innerHTML = h;
  pop.hidden = false;
  var r = stage.getBoundingClientRect();
  var pw = Math.min(340, r.width * 0.92);
  var ax = m.x * scale + tx + (m._ox || 0), ay = m.y * scale + ty + (m._oy || 0);
  var halfW = (rec && rec.w ? rec.w : 40) / 2 + 8;
  var px = ax + halfW;
  var py = ay - 20;
  if(px + pw > r.width - 10) px = ax - halfW - pw;
  if(px < 10) px = 10;
  pop.style.left = px + 'px';
  /* попап не должен вылезать за нижний край карты: поднимаем с учётом его высоты */
  var popH = pop.offsetHeight || 260;
  pop.style.top = Math.max(10, Math.min(py, r.height - popH - 10)) + 'px';
  var x = pop.querySelector('.x');
  if(x) x.addEventListener('click', hidePop);
  pop.querySelectorAll('.go').forEach(function(a){
    a.addEventListener('click', function(){
      if(a.dataset.wtab) { try { sessionStorage.setItem('wikiTab', a.dataset.wtab); } catch(e){} }
      if(a.dataset.villager) { try { sessionStorage.setItem('wikiTab', 'villagers'); } catch(e){} }
      hidePop();
    });
  });
}

/* --- filters & search --- */
function applyFilters(){
  markers.forEach(function(o){
    var okCat = activeCats[o.el.dataset.cat];
    var okQ = !query || o.el.dataset.name.indexOf(query) !== -1;
    o.el.classList.toggle('hidden', !(okCat && okQ));
  });
  declutter();
}
$('#mapq').addEventListener('input', function(){
  query = this.value.trim().toLowerCase().replace(/ё/g,'е');
  applyFilters();
});

$('#t-valley').addEventListener('click', function(){ loadMap('valley'); });
$('#t-island').addEventListener('click', function(){ loadMap('island'); });

/* --- переход из раздела «Собирательство»: показать регион на карте --- */
function focusForage(region){
  var r = stage.getBoundingClientRect();
  if(r.width < 10){ setTimeout(function(){ focusForage(region); }, 300); return; }
  if(cur !== 'valley') loadMap('valley');
  var rec = null;
  markers.forEach(function(o){ if(o.m.t === 'forage' && o.m.r === region) rec = o; });
  if(!rec) return;
  scale = Math.min(6, Math.max(1.8, r.width / 520));
  tx = r.width / 2 - rec.m.x * scale;
  ty = r.height / 2 - rec.m.y * scale;
  apply();
  showPop(rec.m, rec.el);
}
function checkForageLink(){
  var reg = null;
  try{ reg = sessionStorage.getItem('mapForageRegion'); }catch(e){}
  if(reg){
    try{ sessionStorage.removeItem('mapForageRegion'); }catch(e){}
    focusForage(reg);
  }
}
addEventListener('hashchange', function(){
  if(location.hash === '#map') checkForageLink();
});

addEventListener('resize', function(){ fit(); });
loadMap('valley');
checkForageLink();
})();
