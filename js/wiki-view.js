/* Раздел «Вики»: интерактивные справочники (жители, календарь, культуры, собирательство, узелки, рецепты).
   Зависимости: window.WIKI (wiki-data.js), window.WIKI2 (wiki-more-data.js) */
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
  '<p>Справочники из вики Stardew Valley: жители города с любимыми подарками и советами на день рождения, календарь дней рождения и фестивалей, таблицы культур и собирательства, узелки Зала общины с трекером и рецепты готовки. Всё можно фильтровать, искать и отмечать.</p></header>' +
  '<div class="wtabs" role="tablist" aria-label="Разделы вики">' +
   '<button data-tab="villagers" aria-pressed="true">Жители</button>' +
   '<button data-tab="calendar" aria-pressed="false">Календарь</button>' +
   '<button data-tab="crops" aria-pressed="false">Культуры</button>' +
   '<button data-tab="forage" aria-pressed="false">Собирательство</button>' +
   '<button data-tab="bundles" aria-pressed="false">Узелки</button>' +
   '<button data-tab="recipes" aria-pressed="false">Рецепты</button>' +
  '</div>' +
  '<section id="t-villagers" class="wpanel"></section>' +
  '<section id="t-calendar" class="wpanel" hidden></section>' +
  '<section id="t-crops" class="wpanel" hidden></section>' +
  '<section id="t-forage" class="wpanel" hidden></section>' +
  '<section id="t-bundles" class="wpanel" hidden></section>' +
  '<section id="t-recipes" class="wpanel" hidden></section>' +
 '</div>';

var tabs = root.querySelectorAll('.wtabs button');
var panels = {
  villagers: $('#t-villagers'),
  calendar: $('#t-calendar'),
  crops: $('#t-crops'),
  forage: $('#t-forage'),
  bundles: $('#t-bundles'),
  recipes: $('#t-recipes')
};
function showTab(k){
  tabs.forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.tab === k)); });
  Object.keys(panels).forEach(function(n){ panels[n].hidden = n !== k; });
  if(k === 'crops') renderCrops();
  if(k === 'calendar') renderCalendar();
  if(k === 'forage') renderForage();
  if(k === 'bundles') renderBundles();
  if(k === 'recipes') renderRecipes();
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

function villagerDetailHtml(v){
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
  return '<div class="vdetail"><div class="foto"><img src="img/portraits/' + v.id + '.png" alt="' + v.name + '"></div>' +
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

function showDetail(v){
  var d = panels.villagers.querySelector('#vdetail');
  d.innerHTML = villagerDetailHtml(v);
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
/* события дня: в данных день может быть одним событием или массивом (например, 17 зимы —
   Ночной рынок и день рождения Волшебника одновременно) */
function calEvs(s, day){
  var e = W.calendar[s] ? W.calendar[s][day] : null;
  if(!e) return [];
  return Array.isArray(e) ? e : [e];
}
function renderCalendar(){
  var p = panels.calendar;
  /* статистика: сколько дней рождения и фестивальных дней в году и в каждом сезоне */
  var bdCount = 0, festCount = 0, perSeason = SEASONS.map(function(){ return 0; });
  SEASONS.forEach(function(s, si){
    Object.keys(W.calendar[s] || {}).forEach(function(day){
      calEvs(s, day).forEach(function(ev){
        if(ev.t === 'b') bdCount++; else festCount++;
        perSeason[si]++;
      });
    });
  });
  var total = bdCount + festCount;

  var h = '<p class="hint" style="margin-bottom:.6rem">Календарь как в игре: дни рождения розовым с портретами, фестивали золотым с картинками. Наведите курсор на отмеченный день — появится краткая подсказка, нажмите — подробности: у именинника любимые подарки и куда идти за подарком-рецептом, у фестиваля место и описание. Календарём можно пользоваться с клавиатуры (Tab + Enter).</p>';
  h += '<div class="legend">' +
    '<span><i class="lb"></i> день рождения</span>' +
    '<span><i class="lf"></i> фестиваль</span>' +
    '<span class="dim">Всего отмечено событий: <b>' + total + '</b> · дней рождения: ' + bdCount + ' · фестивальных: ' + festCount + '</span></div>';
  h += '<div class="chips" id="cal-seas">';
  ['Все'].concat(SEASONS).forEach(function(s, i){
    var si = i - 1;
    var n = si === -1 ? total : perSeason[si];
    /* цвет фона сезона — как у чипов сезонов на вкладке «Рыба» */
    h += '<button type="button" class="chip' + (si >= 0 ? ' s' + si : '') + '" data-si="' + si + '" aria-pressed="' + (calSeas === si) + '">' + s + ' <small>' + n + '</small></button>';
  });
  h += '</div><div class="calwrap' + (calSeas === -1 ? '' : ' one') + '">';
  SEASONS.forEach(function(s, si){
    if(calSeas !== -1 && calSeas !== si) return;
    h += '<div class="calseason"><h4>' + s + ' <small>' + perSeason[si] + '</small></h4><div class="calgrid">';
    CALQ.forEach(function(d){ h += '<div class="caldow">' + d + '</div>'; });
    for(var day = 1; day <= 28; day++){
      var evs = calEvs(s, day);
      if(evs.length){
        var hasB = evs.some(function(e){ return e.t === 'b'; });
        var hasF = evs.some(function(e){ return e.t === 'f'; });
        var tip = evs.map(function(e){
          return e.t === 'b' ? day + ' ' + seasonGen(si) + ' — день рождения: ' + e.n
                             : day + ' ' + seasonGen(si) + ' — ' + e.n;
        }).join('; ');
        var inner = '<span class="dn">' + day + '</span>';
        evs.forEach(function(e){
          if(e.t === 'b'){
            var vil = W.villagers.filter(function(v){ return v.name === e.n; })[0];
            inner += vil ? '<img src="img/portraits/' + vil.id + '.png" alt="' + e.n + '" title="' + e.n + '">'
                         : '<div class="fn">' + e.n + '</div>';
          } else if(FEST_ICON[e.n]){
            inner += '<img class="ficon" src="' + FEST_ICON[e.n] + '" alt="" title="' + e.n + '">';
          }
        });
        evs.forEach(function(e){ if(e.t === 'f') inner += '<div class="fn">' + e.n + '</div>'; });
        h += '<div class="calday ev' + (hasB ? ' b' : '') + (hasF ? ' f' : '') + '" role="button" tabindex="0" data-day="' + day + '" data-si="' + si + '" title="' + tip + '" aria-label="' + tip + '">' + inner + '</div>';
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

  function openDay(el){
    var si = parseInt(el.dataset.si, 10), day = parseInt(el.dataset.day, 10);
    var evs = calEvs(SEASONS[si], day);
    var box = p.querySelector('#calinfo');
    var parts = [], vIds = [];
    evs.forEach(function(ev){
      if(ev.t === 'b'){
        var vil = W.villagers.filter(function(v){ return v.name === ev.n; })[0];
        if(vil){
          parts.push(villagerDetailHtml(vil) +
            '<div style="flex-basis:100%"><button type="button" class="fbtn cal-open-v">Открыть карточку в разделе «Жители»</button></div>');
          vIds.push(vil.id);
        } else {
          parts.push('<div style="flex:1;min-width:240px"><h3>' + ev.n + '</h3>' +
            '<div class="meta"><b>День рождения:</b> ' + day + ' ' + seasonGen(si) + ' (' + seasonFull(si) + ')</div></div>');
        }
      } else {
        var icon = FEST_ICON[ev.n] ? '<div class="foto"><img src="' + FEST_ICON[ev.n] + '" alt=""></div>' : '';
        /* однодневный фестиваль: в игре в этот день закрыты магазины города */
        var spans = Object.keys(W.calendar[SEASONS[si]]).filter(function(d){
          return calEvs(SEASONS[si], d).some(function(e){ return e.n === ev.n; });
        }).length;
        var shops = spans === 1 ? '<div class="meta"><b>Важно:</b> в этот день магазины города закрыты — купите всё нужное заранее.</div>' : '';
        parts.push(icon + '<div style="flex:1;min-width:240px"><h3>' + ev.n + '</h3>' +
          '<div class="meta"><b>Дата:</b> ' + day + ' ' + seasonGen(si) + ' (' + seasonFull(si) + ')' + (spans > 1 ? ' · проходит ' + spans + ' дня' : '') + '</div>' +
          '<div class="about" style="margin-top:.4rem">' + (ev.info || ev.n) + '</div>' + shops + '</div>');
      }
    });
    box.innerHTML = parts.join('<div style="flex-basis:100%;height:0"></div>');
    box.querySelectorAll('.cal-open-v').forEach(function(btn, idx){
      btn.addEventListener('click', function(){
        selV = vIds[idx]; vsn = -1; vq = '';
        showTab('villagers');
        renderVillagers();
      });
    });
    box.hidden = false;
    if(box.scrollIntoView) try{ box.scrollIntoView({ behavior:'smooth', block:'nearest' }); }catch(e){}
  }
  p.querySelectorAll('.calday.ev').forEach(function(el){
    el.addEventListener('click', function(){ openDay(el); });
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openDay(el); }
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
    '<span class="hint">Цены без учёта качества и профессий. Нажмите на заголовок столбца для сортировки. «Особые» — культуры без привязки к сезону: теплица, Имбирный остров, горшок для грядок.</span></div>' +
    '<div class="tcard"><table id="ctable"><thead><tr>' +
    '<th data-k="n">Культура</th><th>Сезон</th><th>Семена</th><th data-k="days" class="num">Рост, дн.</th><th data-k="reg" class="num">Повтор, дн.</th><th data-k="sell" class="num">Цена, g</th><th data-k="gpd" class="num">g/день</th>' +
    '</tr></thead><tbody></tbody></table></div>';
  var chips = p.querySelector('#cseas');
  /* счётчики культур: по сезонам и «особые» (без сезона — теплица, остров и т.п.) */
  var perSe = SEASONS.map(function(_, i){
    return W.crops.filter(function(c){ return c.se.indexOf(i) !== -1; }).length;
  });
  var nSpecial = W.crops.filter(function(c){ return !c.se.length; }).length;
  ['Все'].concat(SEASONS).concat(['Особые']).forEach(function(s, i){
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button';
    var n = i === 0 ? W.crops.length : (i === 5 ? nSpecial : perSe[i - 1]);
    b.innerHTML = s + ' <small>' + n + '</small>';
    b.setAttribute('aria-pressed', String((cse === -1 && i === 0) || cse === i - 1));
    b.title = i === 5 ? 'Культуры, которые растут вне обычных сезонов' : '';
    b.addEventListener('click', function(){ cse = i - 1; renderCrops(); });
    chips.appendChild(b);
  });
  var tb = p.querySelector('#ctable tbody');
  var list = W.crops.filter(function(c){
    /* cse === 4 — выбранный фильтр «Особые»: культуры с пустым списком сезонов */
    var okS = cse === -1 || (cse === 4 ? c.se.length === 0 : c.se.indexOf(cse) !== -1);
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
    var seas = c.se.length ? c.se.map(function(s){ return '<span class="sdot s' + s + '" title="' + seasonFull(s) + '"></span>'; }).join('')
      : '<span class="spchip" title="Растёт вне обычных сезонов: теплица, Имбирный остров, горшок для грядок">Особые</span>';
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

/* ============ Узелки (Зал общины) ============ */
var bSeen = (function(){ try{ return new Set(JSON.parse(localStorage.getItem('svh-bundles') || '[]')); }catch(e){ return new Set(); } })();
function saveBSeen(){ try{ localStorage.setItem('svh-bundles', JSON.stringify(Array.from(bSeen))); }catch(e){} }
function bid(r, b, i){ return r + '-' + b + '-' + i; }
function renderBundles(){
  var p = panels.bundles;
  var D = (window.WIKI2 || {}).bundles;
  if(!D){ p.innerHTML = '<p class="hint">Данные узелков не загрузились — проверьте js/wiki-more-data.js.</p>'; return; }
  var total = 0, got = 0;
  D.forEach(function(room, ri){
    room.bundles.forEach(function(b, bi){
      if(b.g){ total++; if(bSeen.has(bid(ri, bi, 0))) got++; return; }
      (b.items || []).forEach(function(it, ii){ total++; if(bSeen.has(bid(ri, bi, ii))) got++; });
    });
  });
  var h = '<p class="hint" style="margin-bottom:.6rem">Узелки Зала общины: что положить в каждый узелок и где это взять. Нажмите на предмет, чтобы отметить собранным — отметки сохраняются в браузере. Все узелки комнаты дают её награду; узелки Сейфа — просто деньги, остальное вы найдёте в других разделах сайта.</p>';
  h += '<div class="fstat"><div class="fprogwrap"><div class="fprog" id="bprog"></div></div>' +
    '<span id="bcount"></span></div>';
  h += '<div class="brooms">';
  D.forEach(function(room, ri){
    var roomTotal = 0, roomGot = 0;
    room.bundles.forEach(function(b, bi){
      if(b.g){ roomTotal++; if(bSeen.has(bid(ri, bi, 0))) roomGot++; return; }
      (b.items || []).forEach(function(_, ii){ roomTotal++; if(bSeen.has(bid(ri, bi, ii))) roomGot++; });
    });
    var roomDone = roomTotal > 0 && roomGot === roomTotal;
    h += '<div class="broom' + (roomDone ? ' done' : '') + '"><h4>' + room.n +
      ' <span class="bmini' + (roomGot ? '' : ' zero') + '">' + roomGot + '/' + roomTotal + '</span>' +
      (roomDone ? ' <span class="bdone">✓ комната собрана</span>' : '') + '</h4>' +
      '<div class="breward"><b>Награда:</b> ' + room.reward + '</div>';
    room.bundles.forEach(function(b, bi){
      if(b.g){
        var on = bSeen.has(bid(ri, bi, 0));
        h += '<div class="bbundle' + (on ? ' done' : '') + '">' +
          '<div class="bitem' + (on ? ' on' : '') + '" role="button" tabindex="0" data-r="' + ri + '" data-b="' + bi + '" data-i="0">' +
          '<span class="box">' + (on ? '✓' : '') + '</span>' +
          '<span class="btxt"><b>' + b.n + '</b>' +
          '<span class="hintt">Внести деньги в ларец Сейфа. <b>Награда:</b> ' + b.reward + '</span></span></div></div>';
        return;
      }
      var bGot = (b.items || []).filter(function(_, ii){ return bSeen.has(bid(ri, bi, ii)); }).length;
      var bDone = bGot === b.items.length;
      h += '<div class="bbundle' + (bDone ? ' done' : '') + '"><div class="bname"><span>' + b.n + '</span>' +
        '<span class="bright">' + (bDone ? '<span class="bdone">✓</span>' : '') +
        '<span class="bmini' + (bGot ? '' : ' zero') + '">' + bGot + '/' + b.items.length + '</span></span></div>';
      (b.items || []).forEach(function(it, ii){
        var on = bSeen.has(bid(ri, bi, ii));
        h += '<div class="bitem' + (on ? ' on' : '') + '" role="button" tabindex="0" data-r="' + ri + '" data-b="' + bi + '" data-i="' + ii + '">' +
          '<span class="box">' + (on ? '✓' : '') + '</span>' +
          '<span class="btxt"><b>' + it.n + '</b>' + (it.q > 1 ? ' ×' + it.q : '') +
          '<span class="hintt">' + it.s + '</span></span></div>';
      });
      h += '<div class="breward"><b>Награда узелка:</b> ' + b.reward + '</div></div>';
    });
    h += '</div>';
  });
  h += '</div>';
  p.innerHTML = h;
  function updStat(){
    var pct = total ? Math.round(got / total * 100) : 0;
    var bar = p.querySelector('#bprog'), cnt = p.querySelector('#bcount');
    if(bar){ bar.style.width = pct + '%'; bar.textContent = pct + '%'; }
    if(cnt) cnt.textContent = 'Отмечено: ' + got + ' из ' + total + ' предметов' +
      (pct === 100 ? ' — Зал общины восстановлен!' : '') + '. Отметки сохраняются в браузере.';
  }
  updStat();
  p.querySelectorAll('.bitem').forEach(function(el){
    el.addEventListener('click', function(){
      var k = bid(+el.dataset.r, +el.dataset.b, +el.dataset.i);
      if(bSeen.has(k)) bSeen.delete(k); else bSeen.add(k);
      saveBSeen();
      renderBundles();
    });
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault();
        var k = bid(+el.dataset.r, +el.dataset.b, +el.dataset.i);
        if(bSeen.has(k)) bSeen.delete(k); else bSeen.add(k);
        saveBSeen(); renderBundles();
      }
    });
  });
}

/* ============ Рецепты (готовка) ============ */
var rLearned = (function(){ try{ return new Set(JSON.parse(localStorage.getItem('svh-recipes') || '[]')); }catch(e){ return new Set(); } })();
function saveRLearned(){ try{ localStorage.setItem('svh-recipes', JSON.stringify(Array.from(rLearned))); }catch(e){} }
var rq = '', rcat = -1, rbuf = false, rsort = { k: '', dir: 1 };
var RCATS = [
  { k: 'npc',   n: 'От жителей' },
  { k: 'tv',    n: 'ТВ «Королева соуса»' },
  { k: 'skill', n: 'Навыки' },
  { k: 'shop',  n: 'Покупка' }
];
function rn(s){ return String(s).replace(/ё/g,'е').toLowerCase().replace(/[«».,]/g,'').replace(/\s+/g,' ').trim(); }
/* кто из жителей считает блюдо любимым подарком (по данным вики жителей) */
var DISH_FANS = (function(){
  var fans = {};
  W.villagers.forEach(function(v){
    (v.loves || []).forEach(function(l){
      var key = rn(l);
      if (key === 'окунь с хруст корочкой') key = 'окунь с хрустящей корочкой';
      if (key === 'черничный пирог') key = 'черничный тарт';
      fans[key] = (fans[key] || []).concat(v.name);
    });
  });
  return fans;
})();
function renderRecipes(){
  var p = panels.recipes;
  var D = (window.WIKI2 || {}).recipes;
  if(!D){ p.innerHTML = '<p class="hint">Данные рецептов не загрузились — проверьте js/wiki-more-data.js.</p>'; return; }
  var h = '<div class="wbar">' +
    '<input type="text" id="rq" placeholder="Найти блюдо или ингредиент…" value="' + rq + '">' +
    '<div class="chips" id="rcats"></div>' +
    '<span class="hint">Нажмите на блюдо — подробности и кто его любит; на ингредиент — поиск блюд с ним; галочка — рецепт уже изучен (сохраняется). Бонус длится указанное время; цены — без качества и «Приправы Ки».</span></div>' +
    '<div class="fstat"><div class="fprogwrap"><div class="fprog" id="rprog"></div></div>' +
    '<span id="rlearncount"></span></div>' +
    '<div class="tcard"><table id="rtable"><thead><tr>' +
    '<th class="chk" title="Рецепт изучен">✓</th>' +
    '<th class="sortable" data-k="n">Блюдо</th>' +
    '<th>Состав</th>' +
    '<th class="sortable" data-k="s">Где взять рецепт</th>' +
    '<th class="sortable num" data-k="e">Энергия / Здоровье</th>' +
    '<th>Бонус</th>' +
    '<th class="sortable num" data-k="p">Цена, з.</th>' +
    '</tr></thead><tbody></tbody></table></div>';
  p.innerHTML = h;
  var chips = p.querySelector('#rcats');
  var counts = { all: D.length, buff: D.filter(function(r){ return r.buf; }).length };
  RCATS.forEach(function(c){ counts[c.k] = D.filter(function(r){ return r.cat === c.k; }).length; });
  [['all', 'Все']].concat(RCATS).concat([{ k: 'buff', n: 'С бафами' }]).forEach(function(c){
    var k = c[0] || c.k, n = c[1] || c.n;
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button';
    b.innerHTML = n + ' <small>' + counts[k] + '</small>';
    b.setAttribute('aria-pressed', String(k === 'buff' ? rbuf : (rcat === -1 && k === 'all')));
    b.addEventListener('click', function(){
      if(k === 'buff'){ rbuf = !rbuf; } else { rcat = (k === 'all') ? -1 : k; }
      renderRecipes();
    });
    chips.appendChild(b);
  });
  var tb = p.querySelector('#rtable tbody');
  function updLearn(){
    var ln = D.filter(function(r){ return rLearned.has(r.n); }).length;
    var pct = Math.round(ln / D.length * 100);
    var bar = p.querySelector('#rprog'), lc = p.querySelector('#rlearncount');
    if(bar){ bar.style.width = pct + '%'; bar.textContent = pct + '%'; }
    if(lc) lc.textContent = 'Изучено рецептов: ' + ln + ' из ' + D.length + '. Найдено сейчас: ' + tb.querySelectorAll('.rrow').length + '.';
  }
  function renderRTbody(){
    var q = rq.toLowerCase().replace(/ё/g, 'е');
    var list = D.filter(function(r){
      var okC = rcat === -1 || r.cat === rcat;
      var okB = !rbuf || r.buf;
      var okQ = !q || (r.n + ' ' + r.ing + ' ' + r.src).toLowerCase().replace(/ё/g, 'е').indexOf(q) !== -1;
      return okC && okB && okQ;
    });
    if(rsort.k){
      var k = rsort.k;
      list = list.slice().sort(function(a, b){
        if(k === 'n' || k === 's') return String(a[k]).localeCompare(String(b[k]), 'ru') * rsort.dir;
        return ((a[k] || 0) - (b[k] || 0)) * rsort.dir;
      });
    }
    var tbh = '';
    list.forEach(function(r){
      var fans = DISH_FANS[rn(r.n)];
      var lrn = rLearned.has(r.n);
      var ing = r.ing.split(/ (?=[А-ЯЁ])/).map(function(t){
        var ingQ = t.replace(/\s*\(.*?\)/g, '').trim().replace(/"/g, '&quot;');
        return '<button type="button" class="gift ring" data-ing="' + ingQ + '" title="Найти блюда с этим ингредиентом">' + t + '</button>';
      }).join(' ');
      tbh += '<tr class="rrow' + (lrn ? ' lrn' : '') + '" data-n="' + r.n.replace(/"/g, '&quot;') + '">' +
        '<td class="chk"><button type="button" class="rlbox" aria-label="Рецепт изучен">' + (lrn ? '✓' : '') + '</button></td>' +
        '<td><button type="button" class="rdish" title="Подробности">' + r.n + ' <small class="dcaret">▾</small></button></td>' +
        '<td>' + ing + '</td>' +
        '<td>' + r.src + '</td>' +
        '<td class="num">' + r.e + ' / ' + r.h + '</td>' +
        '<td>' + (r.buf ? r.buf + (r.dur ? ' · ' + r.dur : '') : '—') + '</td>' +
        '<td class="num">' + (r.p ? r.p.toLocaleString('ru-RU') + ' з.' : '—') + '</td></tr>' +
        '<tr class="rdetail" hidden><td></td><td colspan="6"><b>' + r.d + '</b>' +
        '<div class="rfans"><b>Кого порадовать:</b> ' +
        (fans && fans.length ? fans.join(', ') + ' — это их любимый подарок' : 'никто из жителей не называет это блюдо любимым подарком') + '</div>' +
        '<div class="rfans"><b>Итог:</b> энергия ' + r.e + ', здоровье ' + r.h +
        (r.buf ? ', эффект «' + r.buf + '» на ' + (r.dur || '—') : ', без бафов') +
        (r.p ? ', цена продажи ' + r.p.toLocaleString('ru-RU') + ' з.' : '') + '</div></td></tr>';
    });
    tb.innerHTML = tbh;
    bindRows();
    updLearn();
  }
  function bindRows(){
    tb.querySelectorAll('.rlbox').forEach(function(btn){
      btn.addEventListener('click', function(){
        var row = btn.closest('.rrow');
        var n = row.dataset.n;
        if(rLearned.has(n)) rLearned.delete(n); else rLearned.add(n);
        saveRLearned();
        row.classList.toggle('lrn', rLearned.has(n));
        btn.textContent = rLearned.has(n) ? '✓' : '';
        updLearn();
      });
    });
    tb.querySelectorAll('.rdish').forEach(function(btn){
      btn.addEventListener('click', function(){
        var det = btn.closest('.rrow').nextElementSibling;
        if(det && det.classList.contains('rdetail')){
          det.hidden = !det.hidden;
          var caret = btn.querySelector('.dcaret');
          if(caret) caret.textContent = det.hidden ? '▾' : '▴';
        }
      });
    });
    tb.querySelectorAll('.gift.ring').forEach(function(ch){
      ch.addEventListener('click', function(){
        rq = ch.dataset.ing;
        var inp = p.querySelector('#rq');
        if(inp) inp.value = rq;
        renderRTbody();
      });
    });
  }
  renderRTbody();
  p.querySelector('#rq').addEventListener('input', function(){
    rq = this.value.trim().toLowerCase().replace(/ё/g, 'е');
    renderRTbody();
  });
  p.querySelectorAll('#rtable th.sortable').forEach(function(th){
    th.addEventListener('click', function(){
      var k = th.dataset.k;
      if(rsort.k === k){
        if(rsort.dir === 1) rsort.dir = -1; else { rsort.k = ''; rsort.dir = 1; }
      } else {
        rsort.k = k; rsort.dir = (k === 'n' || k === 's') ? 1 : -1;
      }
      p.querySelectorAll('#rtable th.sortable').forEach(function(x){ x.classList.remove('asc', 'desc'); });
      if(rsort.k) th.classList.add(rsort.dir === 1 ? 'asc' : 'desc');
      renderRTbody();
    });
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
