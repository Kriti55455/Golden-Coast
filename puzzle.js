// theme toggle (mirrors main site)
(function(){
  var btn = document.getElementById('themeToggle');
  var root = document.documentElement;
  btn.addEventListener('click', function(){
    var isTide = root.getAttribute('data-theme') === 'tide';
    if(isTide){
      root.removeAttribute('data-theme');
      btn.textContent = '☀';
      btn.setAttribute('aria-label','Switch to Tide theme');
    } else {
      root.setAttribute('data-theme','tide');
      btn.textContent = '🌊';
      btn.setAttribute('aria-label','Switch to Sandy theme');
    }
  });
})();

// puzzle game
(function(){
  var board = document.getElementById('board');
  var tray = document.getElementById('tray');
  var statusEl = document.getElementById('status');
  var posterSelect = document.getElementById('posterSelect');
  var sizeSelect = document.getElementById('sizeSelect');
  var shuffleBtn = document.getElementById('shuffleBtn');
  var winBanner = document.getElementById('winBanner');
  var playAgainBtn = document.getElementById('playAgainBtn');

  var size = 4;
  var placedCount = 0;
  var currentPiece = null;
  var offsetX = 0, offsetY = 0;

  function imageUrl(){
    var theme = posterSelect.value;
    return 'assets/posters/poster-' + theme + '.jpg';
  }

  function shuffle(arr){
    for(var i = arr.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function buildPuzzle(){
    size = parseInt(sizeSelect.value, 10);
    placedCount = 0;
    winBanner.classList.remove('show');
    statusEl.textContent = 'Drag pieces from the tray into the matching spot.';

    board.style.gridTemplateColumns = 'repeat(' + size + ', 1fr)';
    board.style.gridTemplateRows = 'repeat(' + size + ', 1fr)';
    board.innerHTML = '';
    tray.innerHTML = '';

    var url = imageUrl();
    var indices = [];

    for(var row = 0; row < size; row++){
      for(var col = 0; col < size; col++){
        var idx = row * size + col;
        indices.push(idx);

        var slot = document.createElement('div');
        slot.className = 'slot';
        slot.dataset.index = idx;
        slot.dataset.filled = '0';
        board.appendChild(slot);
      }
    }

    shuffle(indices);

    indices.forEach(function(idx){
      var row = Math.floor(idx / size);
      var col = idx % size;
      var piece = document.createElement('div');
      piece.className = 'piece';
      piece.dataset.index = idx;
      piece.style.backgroundImage = "url('" + url + "')";
      piece.style.backgroundSize = (size * 100) + '% ' + (size * 100) + '%';
      piece.style.backgroundPosition = (size === 1 ? 0 : (col / (size - 1)) * 100) + '% ' + (size === 1 ? 0 : (row / (size - 1)) * 100) + '%';
      var cellPx = Math.round(340 / size);
      piece.style.width = cellPx + 'px';
      piece.style.height = Math.round(cellPx * (768/1408)) + 'px';
      piece.addEventListener('pointerdown', onPointerDown);
      tray.appendChild(piece);
    });
  }

  function onPointerDown(e){
    var piece = e.currentTarget;
    e.preventDefault();
    var rect = piece.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    document.body.appendChild(piece);
    piece.classList.add('dragging');
    currentPiece = piece;
    moveAt(e.clientX, e.clientY);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
  }

  function moveAt(x, y){
    currentPiece.style.left = (x - offsetX) + 'px';
    currentPiece.style.top = (y - offsetY) + 'px';
  }

  function onPointerMove(e){
    if(currentPiece) moveAt(e.clientX, e.clientY);
  }

  function onPointerUp(e){
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    if(!currentPiece) return;

    currentPiece.classList.remove('dragging');
    currentPiece.style.left = '';
    currentPiece.style.top = '';

    var el = document.elementFromPoint(e.clientX, e.clientY);
    var slot = el ? el.closest('.slot') : null;

    if(slot && slot.dataset.filled === '0' && slot.dataset.index === currentPiece.dataset.index){
      slot.appendChild(currentPiece);
      currentPiece.classList.add('placed');
      currentPiece.removeEventListener('pointerdown', onPointerDown);
      slot.dataset.filled = '1';
      placedCount++;
      checkWin();
    } else {
      tray.appendChild(currentPiece);
    }
    currentPiece = null;
  }

  function checkWin(){
    if(placedCount === size * size){
      statusEl.textContent = '';
      winBanner.classList.add('show');
    } else {
      statusEl.textContent = placedCount + ' of ' + (size*size) + ' pieces placed.';
    }
  }

  shuffleBtn.addEventListener('click', buildPuzzle);
  posterSelect.addEventListener('change', buildPuzzle);
  sizeSelect.addEventListener('change', buildPuzzle);
  playAgainBtn.addEventListener('click', buildPuzzle);

  buildPuzzle();
})();
