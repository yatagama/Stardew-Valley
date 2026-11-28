/* Раздел «Вики»: интерактивные справочники (жители, календарь, культуры, собирательство). Зависимость: window.WIKI */
(function(){
"use strict";
var W = window.WIKI;
if(!W) return;

var root = document.getElementById('v-wiki');
if(!root) return;
var $ = function(s){ return root.querySelector(s); };
var VIL = {}; W.villagers.forEach(function(v){ VIL[v.id] = v; });
var SEASONS = ['Весна','Лето','Осень','Зима'];

root.innerHTML =
 '<div class="wrap">' +
  '<header><h1>Интерактивная вики</h1>' +
  '<p>Справочники из вики Stardew Valley: жители города с любимыми подарками и советами на день рождения, календарь дней рождения и фестивалей, таблицы культур и интерактивное собирательство с ценами и трекером сбора. Всё можно фильтровать и искать.</p></header>' +
  '<div class="wtabs" role="tablist" aria-label="Разделы вики">' +
   '<button data-tab="villagers" aria-pressed="true">Жители</button>' +
   '<button data-tab="calendar" aria-pressed="false">Календарь</button>' +
   '<button data-tab="crops" aria-pressed="false">Культуры</button>' +
   '<button data-tab="forage" aria-pressed="false">Собирательство</button>' +
  '</div>' +
  '<section id="t-villagers" class="wpanel"></section>' +
  '<section id="t-calendar" class="wpanel" hidden></section>' +
  '<section id="t-crops" class="wpanel" hidden></section>' +
  '<section id="t-forage" class="wpanel" hidden></section>' +
 '</div>';

var tabs = root.querySelectorAll('.wtabs button');
var panels = {
  villagers: $('#t-villagers'),
  calendar: $('#t-calendar'),
  crops: $('#t-crops'),
  forage: $('#t-forage')
};
function showTab(k){
  tabs.forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.tab === k)); });
  Object.keys(panels).forEach(function(n){ panels[n].hidden = n !== k; });
  if(k === 'crops') renderCrops();
  if(k === 'calendar') renderCalendar();
  if(k === 'forage') renderForage();
}
tabs.forEach(function(b){ b.addEventListener('click', function(){ showTab(b.dataset.tab); }); });

function seasonFull(i){ return SEASONS[i]; }
function seasonGen(i){ return ['весны','лета','осени','зимы'][i]; }

/* ============ Жители ============ */
var selV = null, vq = '', vsn = -1;
function renderVillagers(){
  var p = panels.villagers;
  p.innerHTML = '<div class="wbar">' +
    '<input type="text" id="vq" placeholder="Найти жителя…" value="' + vq + '">' +
    '<div class="chips" id="vseas"></div>' +
    '<span class="hint">Нажмите на карточку, чтобы увидеть подробности, любимые подарки и что подарить на день рождения.</span></div>' +
    '<div class="vgrid" id="vgrid"></div>' +
    '<div id="vdetail"></div>';
  var chips = p.querySelector('#vseas');
  ['Все'].concat(SEASONS).forEach(function(s, i){
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.textContent = s;
    b.setAttribute('aria-pressed', String((vsn === -1 && i === 0) || vsn === i - 1));
    b.addEventListener('click', function(){ vsn = i - 1; renderVillagers(); });
    chips.appendChild(b);
  });
  var grid = p.querySelector('#vgrid');
  var list = W.villagers.filter(function(v){
    var okS = vsn === -1 || v.bs === vsn;
    var okQ = !vq || v.name.toLowerCase().replace(/ё/g,'е').indexOf(vq) !== -1;
    return okS && okQ;
  });
  if(!list.length){ grid.innerHTML = '<p>Никого не найдено.</p>'; }
  list.forEach(function(v){
    var c = document.createElement('div');
    c.className = 'vcard' + (v.mar ? ' mar' : '');
    c.innerHTML = '<img src="img/portraits/' + v.id + '.png" alt="' + v.name + '">' +
      '<div class="nm">' + v.name + '</div>' +
      '<div class="bd">' + (v.bd != null ? v.bd + ' ' + seasonGen(v.bs) : '') + (v.mar ? ' · брак' : '') + '</div>';
    c.addEventListener('click', function(){ selV = v.id; showDetail(v); });
    grid.appendChild(c);
  });
  p.querySelector('#vq').addEventListener('input', function(){ vq = this.value.trim().toLowerCase().replace(/ё/g,'е'); renderVillagers(); });
  if(selV && VIL[selV] && (okSel(VIL[selV]))) showDetail(VIL[selV]); else { selV = null; p.querySelector('#vdetail').innerHTML = ''; }
}
function okSel(v){ return (vsn === -1 || v.bs === vsn) && (!vq || v.name.toLowerCase().replace(/ё/g,'е').indexOf(vq) !== -1); }

function showDetail(v){
  var d = panels.villagers.querySelector('#vdetail');
  var SV = window.SVH || {};
  var bd = SV.bdgifts ? (SV.bdgifts[v.id] || []) : [];
  var bdHtml = bd.length ?
    '<div class="meta bdblock"><b>Что подарить на день рождения?</b>' +
    '<span class="bdnote">Подарок именно в день рождения даёт ×8 к дружбе: любимый — +640 очков, нравящийся — +360, обычный — +160, ненавистный — −640.</span>' +
    '<div class="gifts bdgifts">' +
    bd.map(function(x){ return '<span class="gift bday" title="' + x.t + '"><b>' + x.g + '</b><i>' + x.t + '</i></span>'; }).join('') +
    '</div>' +
    '<span class="bdnote">Универсальные любимые подарки (почти всем): Призматический осколок (его не любит только Хэйли), Кроличья лапка (её не любит только Пенни), Жемчужина.</span></div>'
    : '<div class="meta bdblock"><b>Что подарить на день рождения?</b>' +
      '<span class="bdnote">Подарок именно в день рождения даёт ×8 к дружбе: любимый — +640 очков. Подойдёт любой предмет из списка любимых подарков ниже.</span></div>';
  d.innerHTML = '<div class="vdetail"><div class="foto"><img src="img/portraits/' + v.id + '.png" alt="' + v.name + '"></div>' +
    '<div style="flex:1;min-width:240px">' +
    '<h3>' + v.name + '</h3>' +
    '<div class="meta"><b>День рождения:</b> ' + v.bd + ' ' + seasonGen(v.bs) + ' (' + seasonFull(v.bs) + ')' + (v.mar ? ' · <b>можно вступить в брак</b>' : '') + '</div>' +
    (v.home ? '<div class="meta"><b>Проживает:</b> ' + v.home + '</div>' : '') +
    (v.area ? '<div class="meta"><b>Район карты:</b> ' + v.area + '</div>' : '') +
    (v.family && v.family.length ? '<div class="meta"><b>Семья:</b> ' + v.family.join(', ') + '</div>' : '') +
    '<div class="about" style="margin-top:.4rem">' + v.about + '</div>' +
    bdHtml +
    '<div class="meta" style="margin-top:.5rem"><b>Все любимые подарки:</b></div>' +
    '<div class="gifts" style="display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.3rem">' +
    v.loves.map(function(g){ return '<span class="gift" style="background:var(--paper-2);border:2px solid #c8a25e;border-radius:8px;padding:.1rem .45rem;font-size:.85rem;font-weight:600">' + g + '</span>'; }).join('') +
    '</div></div></div>';
}

/* ============ Календарь ============ */
var CALQ = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
var FEST_ICON = {
  'Яичный фестиваль': 'img/fest/egg.svg',
  'Пустынный фестиваль': 'img/fest/cactus.svg',
  'Цветочные танцы': 'img/fest/flower.svg',
  'Луау': 'img/fest/palm.svg',
  'Форелевый турнир': 'img/fest/trout.svg',
  'Танец полуночных медуз': 'img/fest/jelly.svg',
  'Ярмарка долины Стардью': 'img/fest/tent.svg',
  'День всех духов': 'img/fest/ghost.svg',
  'Ледовый праздник': 'img/fest/ice.svg',
  'Кальмарофест': 'img/fest/squid.svg',
  'Ночной рынок': 'img/fest/market.svg',
  'Пир Зимней звезды': 'img/fest/star.svg'
};
var calSeas = -1;
function renderCalendar(){
  var p = panels.calendar;
  var h = '<p class="hint" style="margin-bottom:.6rem">Календарь как в игре: дни рождения розовым с портретами, фестивали золотым с картинками. Нажмите на день, чтобы увидеть подробности.</p>';
  h += '<div class="chips" id="cal-seas">';
  ['Все'].concat(SEASONS).forEach(function(s, i){
    var si = i - 1;
    /* цвет фона сезона — как у чипов сезонов на вкладке «Рыба» */
    h += '<button type="button" class="chip' + (si >= 0 ? ' s' + si : '') + '" data-si="' + si + '" aria-pressed="' + (calSeas === si) + '">' + s + '</button>';
  });
  h += '</div><div class="calwrap' + (calSeas === -1 ? '' : ' one') + '">';
  SEASONS.forEach(function(s, si){
    if(calSeas !== -1 && calSeas !== si) return;
    h += '<div class="calseason"><h4>' + s + '</h4><div class="calgrid">';
    CALQ.forEach(function(d){ h += '<div class="caldow">' + d + '</div>'; });
    for(var day = 1; day <= 28; day++){
      var ev = (W.calendar[s] && W.calendar[s][day]) ? W.calendar[s][day] : null;
      if(ev && ev.t === 'b'){
        var vil = W.villagers.filter(function(v){ return v.name === ev.n; })[0];
        var img = vil ? '<img src="img/portraits/' + vil.id + '.png" alt="' + ev.n + '">'
                      : '<div class="fn">' + ev.n + '</div>';
        h += '<div class="calday b" data-info="' + ev.n + ' — день рождения: ' + day + ' ' + seasonGen(si) + '"' +
             (vil ? ' data-img="img/portraits/' + vil.id + '.png"' : '') + '><span class="dn">' + day + '</span>' + img + '</div>';
      } else if(ev && ev.t === 'f'){
        var icon = FEST_ICON[ev.n] ? '<img class="ficon" src="' + FEST_ICON[ev.n] + '" alt="">' : '';
        h += '<div class="calday f" data-info="' + (ev.info || ev.n) + '"' +
             (FEST_ICON[ev.n] ? ' data-img="' + FEST_ICON[ev.n] + '"' : '') + '><span class="dn">' + day + '</span>' + icon + '<div class="fn">' + ev.n + '</div></div>';
      } else {
        h += '<div class="calday"><span class="dn">' + day + '</span></div>';
      }
    }
    h += '</div></div>';
  });
  h += '</div><div id="calinfo" class="vdetail" hidden></div>';
  p.innerHTML = h;
  p.querySelectorAll('#cal-seas .chip').forEach(function(b){
    b.addEventListener('click', function(){ calSeas = parseInt(b.dataset.si, 10); renderCalendar(); });
  });
  p.querySelectorAll('.calday[data-info]').forEach(function(el){
    el.addEventListener('click', function(){
      var box = p.querySelector('#calinfo');
      var pic = el.dataset.img ? '<div class="foto"><img src="' + el.dataset.img + '" alt=""></div>' : '';
      box.hidden = false;
      box.innerHTML = pic + '<div style="flex:1;min-width:240px"><div class="meta">' + el.dataset.info + '</div></div>';
      if(box.scrollIntoView) try{ box.scrollIntoView({ behavior:'smooth', block:'nearest' }); }catch(e){}
    });
  });
}

/* ============ Культуры ============ */
var cq = '', cse = -1, csort = { k: 'n', dir: 1 };
function renderCrops(){
  var p = panels.crops;
  p.innerHTML = '<div class="wbar">' +
    '<input type="text" id="cq" placeholder="Найти культуру…" value="' + cq + '">' +
    '<div class="chips" id="cseas"></div>' +
    '<span class="hint">Цены без учёта качества и профессий. Нажмите на заголовок столбца для сортировки.</span></div>' +
    '<div class="tcard"><table id="ctable"><thead><tr>' +
    '<th data-k="n">Культура</th><th>Сезон</th><th>Семена</th><th data-k="days" class="num">Рост, дн.</th><th data-k="reg" class="num">Повтор, дн.</th><th data-k="sell" class="num">Цена, g</th><th data-k="gpd" class="num">g/день</th>' +
    '</tr></thead><tbody></tbody></table></div>';
  var chips = p.querySelector('#cseas');
  ['Все'].concat(SEASONS).concat(['Особые']).forEach(function(s, i){
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.textContent = s;
    b.setAttribute('aria-pressed', String((cse === -1 && i === 0) || cse === i - 1));
    b.addEventListener('click', function(){ cse = i - 1; renderCrops(); });
    chips.appendChild(b);
  });
  var tb = p.querySelector('#ctable tbody');
  var list = W.crops.filter(function(c){
    var okS = cse === -1 || c.se.indexOf(cse) !== -1;
    var okQ = !cq || c.n.toLowerCase().replace(/ё/g,'е').indexOf(cq) !== -1;
    return okS && okQ;
  }).map(function(c){
    var total = c.days + (c.reg ? (28 - c.days) / c.reg * 1 : 0);
    var gpd = c.sell && c.days ? (c.reg ? c.sell / c.reg : c.sell / c.days) : 0;
    return Object.assign({}, c, { gpd: Math.round(gpd * 100) / 100 });
  });
  list.sort(function(a, b){
    var va = a[csort.k], vb = b[csort.k];
    if(typeof va === 'string') return va.localeCompare(vb, 'ru') * csort.dir;
    return ((va || 0) - (vb || 0)) * csort.dir;
  });
  list.forEach(function(c){
    var tr = document.createElement('tr');
    var seas = c.se.length ? c.se.map(function(s){ return '<span class="sdot s' + s + '" title="' + seasonFull(s) + '"></span>'; }).join('') : '<span title="Особые условия (теплица, остров)">—</span>';
    tr.innerHTML = '<td>' + c.n + '</td>' +
      '<td><span class="seasons">' + seas + '</span></td>' +
      '<td>' + c.seed + '</td>' +
      '<td class="num">' + c.days + '</td>' +
      '<td class="num">' + (c.reg ? c.reg : '—') + '</td>' +
      '<td class="num">' + (c.sell ? c.sell + 'g' : '—') + '</td>' +
      '<td class="num">' + (c.gpd ? c.gpd.toFixed(2) : '—') + '</td>';
    tb.appendChild(tr);
  });
  p.querySelector('#cq').addEventListener('input', function(){ cq = this.value.trim().toLowerCase().replace(/ё/g,'е'); renderCrops(); });
  p.querySelectorAll('th[data-k]').forEach(function(th){
    th.addEventListener('click', function(){
      var k = th.dataset.k;
      if(csort.k === k) csort.dir *= -1; else { csort.k = k; csort.dir = 1; }
      renderCrops();
    });
  });
}

/* ============ Собирательство ============ */
var fq = '', fse = -1, fSel = null;
var seen = (function(){ try{ return new Set(JSON.parse(localStorage.getItem('svh-forage-seen') || '[]')); }catch(e){ return new Set(); } })();
function saveSeen(){ try{ localStorage.setItem('svh-forage-seen', JSON.stringify(Array.from(seen))); }catch(e){} }
function normItem(x){          /* «Ежевика (куст, 8–11 осени)» -> имя + примечание */
  var m = x.match(/^(.+?)\s*\((.+)\)$/);
  return m ? { n: m[1], note: m[2] } : { n: x, note: '' };
}
/* индекс всех диких растений: имя -> сезоны / регионы / примечания */
function forageIndex(){
  var idx = {};
  Object.keys(W.forage).forEach(function(reg){
    SEASONS.forEach(function(s){
      ((W.forage[reg] && W.forage[reg][s]) || []).forEach(function(raw){
        var it = normItem(raw);
        var o = idx[it.n] || (idx[it.n] = { seasons: {}, regions: {}, notes: {} });
        o.seasons[s] = true; o.regions[reg] = true;
        if(it.note) o.notes[reg] = it.note;
      });
    });
  });
  return idx;
}
var FIDX = forageIndex();

function renderForage(){
  var p = panels.forage;
  var SV = window.SVH || {};
  var meta = SV.forageMeta || {};
  var h = '<div class="wbar">' +
    '<input type="text" id="fq" placeholder="Найти предмет…" value="' + fq + '">' +
    '<div class="chips" id="fseas"></div>' +
    '<button type="button" class="freset" id="freset" title="Очистить все отметки сбора">Сбросить отметки</button></div>' +
    '<div class="fstat"><div class="fprogwrap"><div class="fprog" id="fprog"></div></div>' +
    '<span id="fcount"></span></div>' +
    (SV.forageTips && SV.forageTips.length ?
      '<div class="ftips"><b>Полезно знать:</b><ul>' +
      SV.forageTips.map(function(t){ return '<li>' + t + '</li>'; }).join('') + '</ul></div>' : '') +
    '<div id="fdetail"></div><div class="fgrid" id="fgrid"></div>';
  p.innerHTML = h;

  /* чипсы сезонов + прогресс в каждом */
  var chips = p.querySelector('#fseas');
  var perSeason = {};
  SEASONS.forEach(function(s, i){
    perSeason[i] = 0;
    Object.keys(FIDX).forEach(function(n){ if(FIDX[n].seasons[s]) perSeason[i]++; });
  });
  var allCount = Object.keys(FIDX).length;
  ['Все'].concat(SEASONS).forEach(function(s, i){
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button';
    var cnt = i === 0 ? allCount : perSeason[i - 1];
    b.innerHTML = s + ' <small>' + cnt + '</small>';
    b.setAttribute('aria-pressed', String((fse === -1 && i === 0) || fse === i - 1));
    b.addEventListener('click', function(){ fse = i - 1; renderForage(); });
    chips.appendChild(b);
  });

  /* прогресс сбора */
  function updProgress(){
    var names = Object.keys(FIDX).filter(function(n){
      return fse === -1 || FIDX[n].seasons[SEASONS[fse]];
    });
    var got = names.filter(function(n){ return seen.has(n); }).length;
    var pct = names.length ? Math.round(got / names.length * 100) : 0;
    var bar = p.querySelector('#fprog');
    var cnt = p.querySelector('#fcount');
    if(bar){ bar.style.width = pct + '%'; bar.textContent = pct + '%'; }
    if(cnt) cnt.textContent = 'Отмечено собранным: ' + got + ' из ' + names.length + ' видов' +
      (fse === -1 ? ' (все сезоны)' : ' — ' + SEASONS[fse].toLowerCase()) +
      '. Отметки сохраняются в браузере.';
  }
  updProgress();

  var grid = p.querySelector('#fgrid');
  var d = p.querySelector('#fdetail');

  function showFDetail(n){
    var o = FIDX[n], m = meta[n] || {};
    fSel = n;
    var seasons = SEASONS.filter(function(s){ return o.seasons[s]; });
    var regions = Object.keys(o.regions);
    var notes = Object.keys(o.notes).map(function(r){ return '<b>' + r + ':</b> ' + o.notes[r]; });
    var mapBtn = regions.filter(function(r){ return W.valley.some(function(mm){ return mm.t === 'forage' && mm.r === r; }); })[0];
    d.innerHTML = '<div class="vdetail fdetail">' +
      '<div style="flex:1;min-width:240px">' +
      '<h3>' + n + (seen.has(n) ? ' <span class="fdone">собрано ✓</span>' : '') + '</h3>' +
      (m.p != null ? '<div class="meta"><b>Базовая цена продажи:</b> ' + m.p + 'g <span class="fdim">(без учёта качества и профессий)</span></div>' : '') +
      '<div class="meta"><b>Сезоны:</b> ' + seasons.map(function(s, i){ return '<span class="sdot s' + SEASONS.indexOf(s) + '" title="' + s + '"></span> ' + s; }).join(', ') + '</div>' +
      '<div class="meta"><b>Где искать:</b> ' + regions.join(', ') + '</div>' +
      (notes.length ? '<div class="meta">' + notes.join('<br>') + '</div>' : '') +
      (m.d ? '<div class="about" style="margin-top:.4rem">' + m.d + '</div>' : '') +
      (m.u ? '<div class="meta"><b>Где пригодится:</b> ' + m.u + '</div>' : '') +
      '<div class="fbtns">' +
      '<button type="button" class="fbtn" id="ftoggle">' + (seen.has(n) ? '✗ Снять отметку' : '✓ Отметить как собранное') + '</button>' +
      (mapBtn ? '<button type="button" class="fbtn" id="fmap">Показать «' + mapBtn + '» на карте</button>' : '') +
      '</div></div></div>';
    d.hidden = false;
    var tg = d.querySelector('#ftoggle');
    tg.addEventListener('click', function(){
      if(seen.has(n)) seen.delete(n); else seen.add(n);
      saveSeen(); updProgress(); showFDetail(n); renderFGrid();
    });
    var mb = d.querySelector('#fmap');
    if(mb) mb.addEventListener('click', function(){
      try{ sessionStorage.setItem('mapForageRegion', mapBtn); }catch(e){}
      location.hash = '#map';
    });
    if(d.scrollIntoView) try{ d.scrollIntoView({ behavior:'smooth', block:'nearest' }); }catch(e){}
  }

  function renderFGrid(){
    var list = Object.keys(FIDX).filter(function(n){
      var okS = fse === -1 || FIDX[n].seasons[SEASONS[fse]];
      var okQ = !fq || n.toLowerCase().replace(/ё/g,'е').indexOf(fq) !== -1;
      return okS && okQ;
    }).sort(function(a, b){
      return (seen.has(b) ? 1 : 0) - (seen.has(a) ? 1 : 0) || a.localeCompare(b, 'ru');
    });
    grid.innerHTML = '';
    if(!list.length){ grid.innerHTML = '<p>Ничего не найдено.</p>'; return; }
    list.forEach(function(n){
      var o = FIDX[n], m = meta[n] || {};
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'fcard' + (seen.has(n) ? ' done' : '') + (fSel === n ? ' sel' : '');
      c.innerHTML =
        '<span class="fchk" title="Отметить как собранное">' + (seen.has(n) ? '✓' : '') + '</span>' +
        '<span class="fnm">' + n + '</span>' +
        (m.p != null ? '<span class="fprice">' + m.p + 'g</span>' : '') +
        '<span class="seasons">' + SEASONS.map(function(s, i){
          return o.seasons[s] ? '<span class="sdot s' + i + '" title="' + s + '"></span>' : '';
        }).join('') + '</span>' +
        '<span class="freg">' + Object.keys(o.regions).join(' · ') + '</span>';
      c.addEventListener('click', function(e){
        if(e.target.classList.contains('fchk')){
          if(seen.has(n)) seen.delete(n); else seen.add(n);
          saveSeen(); updProgress(); renderFGrid(); if(fSel === n) showFDetail(n);
          return;
        }
        showFDetail(n);
      });
      grid.appendChild(c);
    });
  }
  renderFGrid();

  p.querySelector('#fq').addEventListener('input', function(){ fq = this.value.trim().toLowerCase().replace(/ё/g,'е'); renderFGrid(); });
  p.querySelector('#freset').addEventListener('click', function(){
    seen.clear(); saveSeen(); fSel = null; renderForage();
  });
}

/* hash deep-links from map popups */
addEventListener('hashchange', function(){
  if(location.hash !== '#wiki') return;
  var vt = sessionStorage.getItem('wikiTab');
  if(vt) { showTab(vt); sessionStorage.removeItem('wikiTab'); }
});

showTab('villagers');
renderVillagers();
})();
