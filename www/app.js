// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 향 고르기. 글자를 먼저 보여준 뒤에 3D를 불러오고, 문제가 생기면 사진으로 바꾼다.
(function () {
  // [이름, 향의 느낌, 병 속의 색]. 식물의 모양은 src/scene.src.js 에 있다.
  var NOTES = [
    [['베르가못', '쌉쌀한 귤껍질', '#e3d95a'], ['배', '차고 물기 많은 배', '#f0cd6e'], ['박하', '막 뜯은 박하 잎', '#7cc79a']],
    [['장미', '물에 젖은 장미', '#e0607a'], ['재스민', '저녁에 피는 재스민', '#f7efd2'], ['무화과', '무화과 잎과 풋열매', '#7f9d55']],
    [['삼나무', '갓 켠 삼나무', '#b8683f'], ['호박 수지', '따뜻한 호박 수지', '#e0861f'], ['이끼', '비 온 뒤의 이끼', '#5d7433']]
  ];
  // 때마다 [이름, 문장]. 0, 1, 2 자리에 그때 맡는 향이 들어간다.
  var WHEN = [['바로', 0], ['두 시간', 1], ['여덟 시간', 2]];
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); }, canvas = $('cv'), message = document.querySelector('[name=message]'), scene = null, pick = [0, 0, 0], when = 0, filled = '';
  function note(r) { return NOTES[r][pick[r]]; }
  // 받침이 있으면 이, 없으면 가
  function ga(t) { return t + ((t.charCodeAt(t.length - 1) - 44032) % 28 ? '이' : '가'); }
  function draw() {
    document.querySelectorAll('[data-row]').forEach(function (box) { box.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(pick[box.dataset.row] === i)); }); });
    $('when').querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(when === i)); });
    $('smell').textContent = when === 0 ? ga(note(0)[1]) + ' 먼저 올라옵니다.' : when === 1 ? ga(note(1)[1]) + ' 살갗에 자리 잡습니다.' : note(2)[1] + '만 옷깃에 남았습니다.';
    document.querySelector('.top').classList.toggle('night', when === 2 && root.classList.contains('d3'));
    if (scene) scene.set(pick.slice(), when);
  }
  function button(box, text, click) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', function () { click(); draw(); }); box.appendChild(b); return b; }
  document.querySelectorAll('[data-row]').forEach(function (box) { var r = Number(box.dataset.row); NOTES[r].forEach(function (n, i) { button(box, n[0], function () { pick[r] = i; when = r; }); }); });
  WHEN.forEach(function (w) { button($('when'), w[0], function () { when = w[1]; }); });
  $('book').addEventListener('click', function () {
    var text = '고른 향: ' + note(0)[0] + ', ' + note(1)[0] + ', ' + note(2)[0] + '\n쓰는 때와 좋아하는 향: ';
    if (!message.value || message.value === filled) { message.value = filled = text; message.dispatchEvent(new Event('input', { bubbles: true })); }
    $('ask').scrollIntoView();
  });
  // 미리 채운 글의 빈칸을 적지 않으면 보내지 않는다.
  function check() { message.setCustomValidity(/쓰는 때와 좋아하는 향:\s*$/.test(message.value) ? '쓰는 때와 좋아하는 향 뒤에 이어서 적어 주세요.' : ''); }
  message.addEventListener('input', check); message.form.addEventListener('reset', function () { setTimeout(check); });
  function flat() { scene = null; root.classList.remove('d3'); draw(); }
  $('dock').hidden = false; draw();   // 고르는 칸은 3D가 없어도 쓸 수 있다.
  if (!root.classList.contains('d3')) return;
  function load() {
    var font = document.fonts ? Promise.race([document.fonts.load('40px Diphylleia', '여음').catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : null;
    Promise.all([import('./scene.js'), font]).then(function (all) { return all[0].start(canvas, { still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat, name: '여음', colors: NOTES.map(function (r) { return r.map(function (n) { return n[2]; }); }) }); }).then(function (s) { scene = s; draw(); canvas.classList.add('on'); }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 가격과 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var box = document.getElementById('ct'), groups = {}; box.textContent = '';
    items.forEach(function (item) {
      var name = item.group || '향수', list = groups['$' + name];
      if (!list) { var one = add(box, 'article'); add(one, 'h3', name); list = groups['$' + name] = add(one, 'ul'); }
      var li = add(list, 'li'), price = item.soldout ? '다 팔렸습니다' : /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')).toLocaleString('ko-KR') + '원' : item.price;
      add(li, 'b', item.name); add(li, 'span', item.text, 'd'); add(li, 'span', price, 'p');
    });
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
