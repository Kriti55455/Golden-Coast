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
      btn.setAttribute('aria-label','Switch to Calm theme');
    }
  });

  var canvas = document.getElementById('seaCanvas');
  var ctx = canvas.getContext('2d');
  var w, h, t = 0;

  function resize(){
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  var layers = [
    { amp: 10, freq: 0.018, speed: 0.026, yOff: 0.10, color: 'rgba(217,164,65,0.20)', noise: 3 },
    { amp: 15, freq: 0.014, speed: 0.019, yOff: 0.22, color: 'rgba(120,140,110,0.28)', noise: 4 },
    { amp: 20, freq: 0.010, speed: 0.014, yOff: 0.38, color: 'rgba(45,110,110,0.42)', noise: 6 },
    { amp: 26, freq: 0.007, speed: 0.010, yOff: 0.58, color: 'rgba(18,59,69,0.62)', noise: 8 },
    { amp: 34, freq: 0.005, speed: 0.007, yOff: 0.80, color: 'rgba(7,28,32,0.88)', noise: 10 }
  ];

  function drawBackdrop(){
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0c2b30');
    sky.addColorStop(0.35, '#0a2226');
    sky.addColorStop(1, '#040f11');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    var vign = ctx.createRadialGradient(w * 0.5, h * 0.35, h * 0.15, w * 0.5, h * 0.5, h * 0.85);
    vign.addColorStop(0, 'rgba(0,0,0,0)');
    vign.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, w, h);
  }

  var glints = [];
  for(var g = 0; g < 22; g++){
    glints.push({
      x: Math.random(),
      layer: Math.floor(Math.random() * layers.length),
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03,
      r: 0.6 + Math.random() * 1.4
    });
  }

  function waveY(layer, x){
    var baseY = h * layer.yOff;
    var n = Math.sin(x * layer.freq * 3.3 + t * layer.speed * 1.7) * layer.noise;
    return baseY + Math.sin(x * layer.freq + t * layer.speed) * layer.amp + n;
  }

  function drawWave(layer){
    ctx.beginPath();
    ctx.moveTo(0, h);
    for(var x = 0; x <= w; x += 5){
      ctx.lineTo(x, waveY(layer, x));
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, h * layer.yOff, 0, h);
    grad.addColorStop(0, layer.color);
    grad.addColorStop(1, 'rgba(4,14,16,0.92)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function drawGlints(){
    for(var i = 0; i < glints.length; i++){
      var gl = glints[i];
      var layer = layers[gl.layer];
      var x = gl.x * w;
      var y = waveY(layer, x) - 2;
      var flicker = (Math.sin(t * gl.speed + gl.phase) + 1) / 2;
      if(flicker < 0.55) continue;
      var alpha = (flicker - 0.55) / 0.45 * 0.85;
      ctx.beginPath();
      ctx.arc(x, y, gl.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,240,210,' + alpha.toFixed(2) + ')';
      ctx.fill();
    }
  }

  function loop(){
    if(root.getAttribute('data-theme') === 'tide'){
      drawBackdrop();
      for(var i = 0; i < layers.length; i++){ drawWave(layers[i]); }
      drawGlints();
      t += 1;
    }
    requestAnimationFrame(loop);
  }
  loop();
