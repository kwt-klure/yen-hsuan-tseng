(function () {
  function solve(rows, cols) {
    var width = cols.length, found = [], grid = [];
    var patterns = rows.map(function (total) {
      var list = [];
      for (var bits = 0; bits < (1 << width); bits++) {
        var row = [], sum = 0;
        for (var j = 0; j < width; j++) { var v = (bits >> j) & 1; row.push(v); sum += v; }
        if (sum === total) { list.push(row); }
      }
      return list;
    });
    (function place(i, left) {
      if (i === rows.length) {
        if (left.every(function (x) { return x === 0; })) { found.push(grid.map(function (r) { return r.slice(); })); }
        return;
      }
      patterns[i].forEach(function (row) {
        var next = left.map(function (x, j) { return x - row[j]; });
        if (next.every(function (x) { return x >= 0; })) { grid[i] = row; place(i + 1, next); }
      });
    })(0, cols.slice());
    return found;
  }

  var STRINGS = {
    en: {
      tally: function (k, n) { return k === 0 ? 'says ' + n : k + ' of ' + n; },
      progress: function (ties, met, all) { return ties + (ties === 1 ? ' tie' : ' ties') + ' placed. ' + met + ' of ' + all + ' numbers match.'; },
      hit: function (k, n) { return 'All eight numbers match. You have found ' + k + ' of ' + n + ' networks. Change some squares to look for another.'; },
      again: 'All eight numbers match, but you already found this one. Change some squares to look for another.',
      all: function (n) { return 'You found all ' + n + '. Now see what they share.'; },
      reveal: 'Show what they share', back: 'Back to the puzzle',
      pair: function (a, b) { return a + ' and ' + b; },
      mark: { yes: 'must know each other', no: "can't know each other", open: 'could go either way' },
      must: function (a, b, a2, b2, c, d) {
        return 'Suppose ' + a + ' and ' + b + " don't know each other. " + a + ' says 3, so ' + a + ' must know ' + b2 + ', ' + c + ' and ' + d + '. ' +
          c + ' and ' + d + ' each say 1, so ' + a + ' is the only one they know in the other class. That leaves ' + a2 + ' with at most ' + b + ' and ' + b2 + ', but ' + a2 + ' says 3. So ' + a + ' and ' + b + ' must know each other.';
      },
      cannot: function (a, b, h1, h2, b2) {
        return 'Suppose ' + a + ' and ' + b + ' know each other. They each say 1, so neither knows anyone else in the other class. ' + h1 + ' and ' + h2 + ' each say 3 and can\'t count ' + b + ', so both of them must know ' + b2 + '. But ' + b2 + ' says 1. So ' + a + ' and ' + b + " can't know each other.";
      },
      open: function (a, b, k, n) { return a + ' and ' + b + ' know each other in ' + k + ' of the ' + n + ' networks. In the other ' + (n - k) + ", they don't. The numbers can't tell you which."; }
    },
    zh: {
      tally: function (k, n) { return k === 0 ? n + ' 個' : k + '／' + n; },
      progress: function (ties, met, all) { return '填了 ' + ties + ' 條連線，' + all + ' 個數字對上了 ' + met + ' 個。'; },
      hit: function (k, n) { return '八個數字都對上了。' + n + ' 種網路，你找到了 ' + k + ' 種。再改幾格，找找看下一種。'; },
      again: '八個數字都對上了，不過這一種剛剛找到過了。再改幾格，找找看別的。',
      all: function (n) { return n + ' 種都找到了。來看看它們有什麼共同點。'; },
      reveal: '看它們的共同點', back: '回去填',
      pair: function (a, b) { return a + '和' + b; },
      mark: { yes: '一定認識', no: '一定不認識', open: '都有可能' },
      must: function (a, b, a2, b2, c, d) {
        return '假設' + a + '和' + b + '不認識。' + a + '說有 3 個，所以一定認識' + b2 + '、' + c + '、' + d + '。' + c + '和' + d + '在另一班都只認識 1 個人，就是' + a + '。這樣' + a2 + '最多只能認識' + b + '和' + b2 + '，可是' + a2 + '說有 3 個，對不上。所以' + a + '和' + b + '一定認識。';
      },
      cannot: function (a, b, h1, h2, b2) {
        return '假設' + a + '和' + b + '認識。他們在另一班都只認識 1 個人，所以不會再認識別人了。' + h1 + '和' + h2 + '都說有 3 個，又都不認識' + b + '，所以兩個人都一定認識' + b2 + '。可是' + b2 + '只認識 1 個人，對不上。所以' + a + '和' + b + '一定不認識。';
      },
      open: function (a, b, k, n) { return n + ' 種網路裡，有 ' + k + ' 種' + a + '和' + b + '認識，另外 ' + (n - k) + ' 種不認識。光看數字，分不出是哪一種。'; }
    }
  };

  [].forEach.call(document.querySelectorAll('.game'), function (game) {
    var say = STRINGS[game.getAttribute('data-strings')];
    var rowHeads = [].slice.call(game.querySelectorAll('th[scope="row"]'));
    var colHeads = [].slice.call(game.querySelectorAll('th[scope="col"]'));
    var name = function (th) { return th.getAttribute('data-name'); };
    var count = function (th) { return Number(th.getAttribute('data-count')); };
    var rows = rowHeads.map(count), cols = colHeads.map(count);
    var answers = solve(rows, cols), total = answers.length;
    var times = rows.map(function (_, i) { return cols.map(function (_, j) {
      return answers.reduce(function (sum, g) { return sum + g[i][j]; }, 0);
    }); });
    var kind = function (i, j) { return times[i][j] === total ? 'yes' : times[i][j] === 0 ? 'no' : 'open'; };

    var grid = rows.map(function () { return cols.map(function () { return 0; }); });
    var seen = [], asking = false, asked = [0, 0];
    var status = game.querySelector('.status'), intro = status.textContent;
    var reason = game.querySelector('.reason'), list = game.querySelector('.found');
    var reveal = game.querySelector('.reveal');

    ['yes', 'no', 'open'].forEach(function (k) {
      var n = 0;
      rows.forEach(function (_, i) { cols.forEach(function (_, j) { if (kind(i, j) === k) { n++; } }); });
      game.querySelector('.n-' + k).textContent = n;
    });

    var cells = rowHeads.map(function (th, i) {
      return [].map.call(th.parentNode.querySelectorAll('td'), function (td, j) {
        var button = document.createElement('button');
        button.type = 'button'; button.className = 'cell';
        button.addEventListener('click', function () {
          if (asking) { asked = [i, j]; draw(); }
          else { grid[i][j] = 1 - grid[i][j]; draw(true); }
        });
        td.appendChild(button);
        return button;
      });
    });

    function explain(i, j) {
      var a = name(rowHeads[i]), b = name(colHeads[j]), k = kind(i, j);
      var others = function (heads, totals, skip, value) {
        return heads.filter(function (_, n) { return n !== skip && totals[n] === value; }).map(name);
      };
      if (k === 'yes') {
        var low = others(colHeads, cols, -1, 1);
        return say.must(a, b, others(rowHeads, rows, i, 3)[0], others(colHeads, cols, j, 3)[0], low[0], low[1]);
      }
      if (k === 'no') {
        var high = others(rowHeads, rows, -1, 3);
        return say.cannot(a, b, high[0], high[1], others(colHeads, cols, j, 1)[0]);
      }
      return say.open(a, b, times[i][j], total);
    }

    function drawFound() {
      list.innerHTML = '';
      answers.forEach(function (g, n) {
        var known = asking || seen.indexOf(n) !== -1;
        var squares = '';
        g.forEach(function (row, i) { row.forEach(function (v, j) {
          squares += '<rect x="' + (j * 10 + 1) + '" y="' + (i * 10 + 1) + '" width="8" height="8"' + (known && v ? ' class="on"' : '') + '/>';
        }); });
        var item = document.createElement('li');
        if (!known) { item.className = 'unfound'; }
        item.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true">' + squares + '</svg>';
        list.appendChild(item);
      });
    }

    function draw(moved) {
      var sums = rows.map(function (_, i) { return grid[i].reduce(function (s, v) { return s + v; }, 0); });
      var colSums = cols.map(function (_, j) { return grid.reduce(function (s, r) { return s + r[j]; }, 0); });
      var met = 0, ties = sums.reduce(function (s, v) { return s + v; }, 0);
      function mark(heads, got, want) {
        heads.forEach(function (th, n) {
          var label = th.querySelector('.says');
          label.textContent = say.tally(asking ? 0 : got[n], want[n]);
          label.classList.toggle('met', !asking && got[n] === want[n]);
          label.classList.toggle('over', !asking && got[n] > want[n]);
          if (got[n] === want[n]) { met++; }
        });
      }
      mark(rowHeads, sums, rows); mark(colHeads, colSums, cols);

      if (moved) {
        status.textContent = say.progress(ties, met, rows.length + cols.length);
        if (met === rows.length + cols.length) {
          var hit = answers.map(function (g) { return JSON.stringify(g); }).indexOf(JSON.stringify(grid));
          if (seen.indexOf(hit) === -1) {
            seen.push(hit);
            status.textContent = seen.length === total ? say.all(total) : say.hit(seen.length, total);
          } else { status.textContent = say.again; }
        }
      }

      cells.forEach(function (row, i) { row.forEach(function (button, j) {
        var label = say.pair(name(rowHeads[i]), name(colHeads[j])), k = kind(i, j);
        if (asking) {
          button.setAttribute('data-mark', k);
          button.removeAttribute('aria-pressed');
          button.setAttribute('aria-label', label + ': ' + say.mark[k]);
        } else {
          if (grid[i][j]) { button.setAttribute('data-mark', 'yes'); } else { button.removeAttribute('data-mark'); }
          button.setAttribute('aria-pressed', String(grid[i][j] === 1));
          button.setAttribute('aria-label', label);
        }
        button.classList.toggle('is-asked', asking && asked[0] === i && asked[1] === j);
      }); });

      if (asking) { reason.textContent = explain(asked[0], asked[1]); }
      game.classList.toggle('is-answer', asking);
      reveal.textContent = asking ? say.back : say.reveal;
      drawFound();
    }

    reveal.addEventListener('click', function () { asking = !asking; draw(); });
    game.querySelector('.clear').addEventListener('click', function () {
      grid.forEach(function (row) { row.fill(0); });
      seen = []; asking = false; asked = [0, 0];
      status.textContent = intro;
      draw();
    });
    draw();
  });
})();
