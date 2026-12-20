/* Figure 2: two models, the same ten questions, five right each. Do they share a wrong answer?
   Kept apart from figure.js and style.css, which the paper publisher compares byte for byte. */
(function () {
  var N = 10, HALF = 5;

  var STRINGS = {
    en: {
      a: 'Model A', b: 'Model B', q: function (i) { return 'Q' + i; },
      score: function (k) { return k + '/10'; },
      right: 'right', wrong: 'wrong',
      cellLabel: function (who, i, ok) { return who + ', question ' + i + ': ' + (ok ? 'right' : 'wrong'); },
      both: function (s) { return s === 1 ? '1 question both got wrong' : s + ' questions both got wrong'; },
      yes: 'Yes, there must be one', no: 'Not necessarily',
      toApart: 'Stagger the answers', toTogether: 'Line them up',
      slider: 'Questions both got wrong',
      afterYes: 'Not quite. Press “Stagger the answers”: both scores stay at 5/10, and the questions both got wrong drop from five to none.',
      afterNo: 'Right. Press “Stagger the answers”: both scores stay at 5/10, and the questions both got wrong drop from five to none.',
      status: function (s) {
        if (s === HALF) { return 'Both scores are 5/10. They missed the same five questions.'; }
        if (s === 0) { return 'Both scores are still 5/10. This time, every question one model missed, the other got right.'; }
        return 'Both scores are still 5/10. They share ' + s + ' wrong ' + (s === 1 ? 'answer' : 'answers') + '.';
      }
    },
    zh: {
      a: '模型甲', b: '模型乙', q: function (i) { return String(i); },
      score: function (k) { return k + '/10'; },
      right: '對', wrong: '錯',
      cellLabel: function (who, i, ok) { return who + '，第 ' + i + ' 題：' + (ok ? '答對' : '答錯'); },
      both: function (s) { return '兩個都答錯的：' + s + ' 題'; },
      yes: '一定找得到', no: '不一定',
      toApart: '一鍵錯開', toTogether: '排回重疊',
      slider: '兩個都答錯的題數',
      afterYes: '再想想。按「一鍵錯開」：兩邊一樣是 5/10，兩個都答錯的題目從五題變成零題。',
      afterNo: '對。按「一鍵錯開」看看：兩邊一樣是 5/10，兩個都答錯的題目從五題變成零題。',
      status: function (s) {
        if (s === HALF) { return '兩邊都是 5/10，錯的剛好是同樣五題。'; }
        if (s === 0) { return '兩邊還是 5/10。可是這次，一個答錯的題目，另一個全都答對。'; }
        return '兩邊還是 5/10，兩個都答錯的有 ' + s + ' 題。';
      }
    }
  };

  // With s questions wrong for both: A misses 1..5; B misses 1..s and 6..(10-s).
  function wrongB(s) {
    var w = {};
    for (var i = 1; i <= s; i++) { w[i] = true; }
    for (var j = HALF + 1; j <= N - s; j++) { w[j] = true; }
    return w;
  }
  function wrongA() { var w = {}; for (var i = 1; i <= HALF; i++) { w[i] = true; } return w; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function setup(fig) {
    var say = STRINGS[fig.getAttribute('data-strings')] || STRINGS.en;
    var stage = fig.querySelector('.overlap-stage');
    if (!stage) { return; }
    var guess = fig.querySelector('.overlap-guess');
    var after = fig.querySelector('.overlap-after');
    var s = HALF;

    // Guess buttons.
    var gb = el('div', 'actions');
    var bYes = el('button', '', say.yes), bNo = el('button', '', say.no);
    bYes.type = bNo.type = 'button';
    gb.appendChild(bYes); gb.appendChild(bNo);
    guess.appendChild(gb);
    var verdict = el('p', 'overlap-verdict');
    verdict.setAttribute('aria-live', 'polite');
    guess.appendChild(verdict);

    // The board.
    var board = el('div', 'overlap-board');
    board.setAttribute('role', 'group');
    var head = el('div', 'overlap-row overlap-head');
    head.appendChild(el('span', 'who', ''));
    for (var i = 1; i <= N; i++) { head.appendChild(el('span', 'qnum', say.q(i))); }
    head.appendChild(el('span', 'score', ''));
    board.appendChild(head);
    var rows = {};
    [['a', say.a], ['b', say.b]].forEach(function (pair) {
      var row = el('div', 'overlap-row');
      row.appendChild(el('span', 'who', pair[1]));
      var cells = [];
      for (var i = 1; i <= N; i++) {
        var c = el('span', 'mark');
        c.setAttribute('role', 'img');
        row.appendChild(c); cells.push(c);
      }
      var sc = el('span', 'score', say.score(HALF));
      row.appendChild(sc);
      board.appendChild(row);
      rows[pair[0]] = { cells: cells, name: pair[1] };
    });
    var shared = el('p', 'overlap-shared');
    stage.appendChild(board);
    stage.appendChild(shared);

    var status = el('p', 'status overlap-status');
    status.setAttribute('aria-live', 'polite');
    stage.appendChild(status);

    var controls = el('div', 'overlap-controls');
    var acts = el('div', 'actions');
    var toggle = el('button', 'overlap-toggle', say.toApart);
    toggle.type = 'button';
    acts.appendChild(toggle);
    controls.appendChild(acts);
    var lab = el('label', 'overlap-slider');
    var lt = el('span', '', say.slider);
    var range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = String(HALF); range.step = '1'; range.value = String(HALF);
    var out = el('output', '', String(HALF));
    lab.appendChild(lt); lab.appendChild(range); lab.appendChild(out);
    controls.appendChild(lab);
    stage.appendChild(controls);

    function draw() {
      var wa = wrongA(), wb = wrongB(s);
      for (var i = 1; i <= N; i++) {
        var okA = !wa[i], okB = !wb[i];
        var ca = rows.a.cells[i - 1], cb = rows.b.cells[i - 1];
        ca.setAttribute('data-ok', okA ? 'yes' : 'no');
        cb.setAttribute('data-ok', okB ? 'yes' : 'no');
        ca.setAttribute('aria-label', say.cellLabel(rows.a.name, i, okA));
        cb.setAttribute('aria-label', say.cellLabel(rows.b.name, i, okB));
        var both = !okA && !okB;
        ca.classList.toggle('both-wrong', both);
        cb.classList.toggle('both-wrong', both);
      }
      shared.textContent = say.both(s);
      status.textContent = say.status(s);
      range.value = String(s);
      out.textContent = String(s);
      range.setAttribute('aria-valuetext', say.both(s));
      toggle.textContent = s === 0 ? say.toTogether : say.toApart;
      if (s === 0) { fig.classList.add('is-apart'); } else { fig.classList.remove('is-apart'); }
      if (s !== HALF || fig.classList.contains('is-moved')) { fig.classList.add('is-moved'); after.hidden = false; }
    }

    function open(answer) {
      fig.classList.add('is-open');
      stage.hidden = false;
      verdict.textContent = answer === 'yes' ? say.afterYes : say.afterNo;
      bYes.setAttribute('aria-pressed', answer === 'yes' ? 'true' : 'false');
      bNo.setAttribute('aria-pressed', answer === 'no' ? 'true' : 'false');
    }
    bYes.addEventListener('click', function () { open('yes'); });
    bNo.addEventListener('click', function () { open('no'); });
    toggle.addEventListener('click', function () { s = (s === 0) ? HALF : 0; draw(); });
    range.addEventListener('input', function () { s = parseInt(range.value, 10); draw(); });

    stage.hidden = true;
    after.hidden = true;
    draw();
    fig.classList.remove('is-moved');
    after.hidden = true;
  }

  var CSS = [
    '.overlap .overlap-stage{display:grid;gap:.9rem;min-width:0}',
    '.overlap-board{display:grid;gap:.35rem;min-width:0}',
    '.overlap-row{display:grid;grid-template-columns:4.2rem repeat(10,minmax(0,1fr)) 2.6rem;gap:.2rem;align-items:center}',
    '.overlap-row .who{font-size:.9rem;white-space:nowrap}',
    '.overlap-row .score{font-size:.9rem;text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:var(--board)}',
    '.overlap-head .qnum{font-size:.75rem;color:var(--soft);text-align:center;font-variant-numeric:tabular-nums}',
    '.overlap .mark{display:grid;place-items:center;aspect-ratio:1;border:1px solid var(--line);min-width:0;transition:background-color .25s}',
    '.overlap .mark::before{content:"";display:block;width:55%;aspect-ratio:1;border-radius:50%}',
    '.overlap .mark[data-ok="yes"]::before{background:var(--board)}',
    '.overlap .mark[data-ok="no"]::before{content:"\\00d7";width:auto;aspect-ratio:auto;border-radius:0;font-size:1.2rem;line-height:1;color:var(--soft)}',
    '.overlap .mark.both-wrong{background:color-mix(in srgb,var(--over) 16%,transparent);border-color:color-mix(in srgb,var(--over) 55%,var(--line))}',
    '.overlap .mark.both-wrong[data-ok="no"]::before{color:var(--over)}',
    '.overlap-shared{font-weight:700;color:var(--over)}',
    '.zh .overlap-shared{font-weight:600}',
    '.overlap-controls{display:grid;gap:.7rem}',
    '.overlap-slider{display:grid;grid-template-columns:auto minmax(6rem,1fr) 1.4rem;gap:.6rem;align-items:center;font-size:.92rem;color:var(--soft)}',
    '.overlap-slider input{width:100%;accent-color:var(--board)}',
    '.overlap-slider output{font-variant-numeric:tabular-nums;color:var(--ink);text-align:right}',
    '.overlap .actions button[aria-pressed="true"]{background:var(--board);color:var(--sheet)}',
    '.overlap-verdict:empty{display:none}',
    '.overlap figcaption{font-size:.92rem;color:var(--soft)}',
    '.overlap-after{display:grid;gap:.6rem;border-top:1px solid var(--line);padding-top:.9rem}',
    '.overlap-after[hidden]{display:none}',
    '@media (prefers-reduced-motion:reduce){.overlap .mark{transition:none}}',
    '@media (max-width:34rem){',
    '  .overlap-row{grid-template-columns:repeat(10,minmax(0,1fr));gap:.18rem}',
    '  .overlap-row .who{order:-2;grid-column:1/7}',
    '  .overlap-row .score{order:-1;grid-column:7/-1}',
    '  .overlap-head .who,.overlap-head .score{display:none}',
    '  .overlap-row:not(.overlap-head){margin-top:.35rem}',
    '  .overlap-slider{grid-template-columns:minmax(0,1fr) 1.4rem}',
    '  .overlap-slider span{grid-column:1/-1}',
    '}'
  ].join('\n');

  function init() {
    var figs = document.querySelectorAll('figure.overlap');
    if (!figs.length) { return; }
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    for (var i = 0; i < figs.length; i++) { setup(figs[i]); }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
