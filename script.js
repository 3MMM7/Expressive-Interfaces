let scene = 0;
let unlocked = false;
let busy = false;

let sceneMinutes = [400, 780, 1380, 1620, 1980];
let hereStates = ['just woke up', 'on lunch', 'half asleep', 'asleep', 'up'];

let homeOffset = -18000;
let awayOffset = 18000;
let awayTemp = 0;
let awayCode = 0;
let weatherLoaded = false;
let nowUnix = 0;

let sentCount = 0;
let waitedCount = 0;
let missedCount = 0;
let msgCount = 0;

let chat = document.getElementById('chat');
let replies = document.getElementById('replies');
let members = document.getElementById('members');
let cue = document.getElementById('cue');
let facedown = document.getElementById('facedown');
let notif = document.getElementById('notif');

function loadWeather(lat, lon, isHome) {
  let url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto&timeformat=unixtime`;

  fetch(url)
    .then(response => response.json())
    .then(data => {
      if (data.error === true) {
        console.error('Error:', data.reason);
        return;
      }
      if (isHome) {
        homeOffset = data.utc_offset_seconds;
        nowUnix = data.current.time;
      } else {
        awayOffset = data.utc_offset_seconds;
        awayTemp = data.current.temperature_2m;
        awayCode = data.current.weather_code;
        weatherLoaded = true;
      }
      updateClocks();
    })
    .catch(error => {
      console.error('Error:', error);
    });
}

function hoursAhead() {
  return (awayOffset - homeOffset) / 3600;
}

function formatMinutes(total) {
  total = Math.floor(total);
  while (total >= 1440) {
    total = total - 1440;
  }
  let h = Math.floor(total / 60);
  let m = total - h * 60;
  let ampm = 'am';
  if (h >= 12) {
    ampm = 'pm';
  }
  let h12 = h;
  if (h12 > 12) {
    h12 = h12 - 12;
  }
  if (h12 === 0) {
    h12 = 12;
  }
  if (m < 10) {
    m = '0' + m;
  }
  return h12 + ':' + m + ' ' + ampm;
}

function hourOf(total) {
  while (total >= 1440) {
    total = total - 1440;
  }
  return Math.floor(total / 60);
}

function isAwake(h) {
  return h >= 8 && h < 22;
}

function weatherWords(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'a few clouds';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 82) return 'showers';
  return 'storms';
}

function lahoreMinutes() {
  return sceneMinutes[scene] + hoursAhead() * 60;
}

function updateClocks() {
  let here = sceneMinutes[scene];
  let there = lahoreMinutes();
  document.getElementById('timeHere').textContent = formatMinutes(here);
  document.getElementById('timeThere').textContent = formatMinutes(there);

  let stateHere = document.getElementById('stateHere');
  stateHere.textContent = hereStates[scene];
  if (scene === 3) {
    stateHere.className = 'state asleep';
  } else {
    stateHere.className = 'state';
  }

  let stateThere = document.getElementById('stateThere');
  if (isAwake(hourOf(there))) {
    stateThere.textContent = 'awake';
    stateThere.className = '';
  } else {
    stateThere.textContent = 'asleep';
    stateThere.className = 'asleep';
  }
}

function colourFor(name) {
  if (name === 'Ammi') return 'ammi';
  if (name === 'Abbu') return 'abbu';
  if (name === 'Khala') return 'khala';
  if (name === 'Hamza') return 'hamza';
  if (name === 'Beta' || name === 'You') return 'beta';
  return 'sana';
}

function bubble(name, text, type, mine, tick) {
  let extra = '';
  if (type === 'photo') {
    extra = '<span class="photo"></span>';
  }
  if (type === 'voice') {
    extra = '<span class="voice">&#9654; ||||| |||| ||||||| 0:47</span>';
  }
  let c = colourFor(name);
  let side = 'row';
  if (mine) {
    side = 'row mine';
  }
  return '<div class="' + side + '"><div class="msg b-' + c + '"><span class="who c-' + c + '">' + name + '</span>' + text + extra + tick + '</div></div>';
}

function addMessage(name, text, type) {
  if (name === 'system') {
    let html = '<div class="row system"><div class="msg">' + text + '</div></div>';
    chat.innerHTML = html + chat.innerHTML;
    return;
  }
  chat.innerHTML = bubble(name, text, type, false, '') + chat.innerHTML;
}

function addMine(text, seen) {
  msgCount++;
  sentCount++;
  let tick = '<span class="tick" id="tick' + msgCount + '">&#10003;</span>';
  if (seen) {
    tick = '<span class="tick seen" id="tick' + msgCount + '">&#10003;&#10003;</span>';
  }
  chat.innerHTML = bubble('You', text, '', true, tick) + chat.innerHTML;
  return msgCount;
}

function markSeen(id) {
  let tick = document.getElementById('tick' + id);
  if (tick) {
    tick.className = 'tick seen';
    tick.innerHTML = '&#10003;&#10003;';
  }
}

function playMessages(list, speed, whenDone) {
  let i = 0;
  busy = true;
  let timer = setInterval(function () {
    if (i >= list.length) {
      clearInterval(timer);
      members.textContent = 'Ammi, Abbu, Khala, Hamza, Sana, You';
      busy = false;
      if (whenDone) {
        whenDone();
      }
      return;
    }
    let m = list[i];
    if (m[0] != 'system') {
      members.textContent = m[0] + ' is typing...';
    }
    addMessage(m[0], m[1], m[2]);
    i++;
  }, speed);
}

function showReplies(options, onPick) {
  let html = '';
  for (let i = 0; i < options.length; i++) {
    html += '<button class="reply r' + i + '" id="r' + i + '">' + options[i] + '</button>';
  }
  replies.innerHTML = html;
  for (let i = 0; i < options.length; i++) {
    document.getElementById('r' + i).addEventListener('click', function () {
      onPick(i, options[i]);
    });
  }
}

function clearReplies() {
  replies.innerHTML = '';
}

function unlock() {
  unlocked = true;
  if (scene < 4) {
    cue.textContent = 'Click anywhere to keep going';
    if (window.innerWidth <= 800) {
      cue.textContent = 'Tap outside the phone to keep going';
    }
    cue.className = 'go';
  }
}

function scene0() {
  let lahore = formatMinutes(lahoreMinutes());
  let overnight = [
    ['Khala', 'Assalam o alaikum everyone', ''],
    ['Hamza', 'yo', ''],
    ['Abbu', 'Forwarded: 10 benefits of eating dates', ''],
    ['Sana', 'did everyone see the card?? its so pretty', ''],
    ['Sana', '', 'photo'],
    ['Ammi', 'Beta did you reach home safely', ''],
    ['Ammi', 'Beta?', ''],
    ['Hamza', 'he is asleep lol', ''],
    ['Sana', 'mehndi is TONIGHT, nobody be late', ''],
    ['Abbu', 'Forwarded: Good morning flowers', ''],
    ['Ammi', 'Call me when you get up beta', ''],
    ['Hamza', 'its literally ' + lahore + ' here bro wake up', '']
  ];
  missedCount = missedCount + overnight.length;
  addMessage('system', overnight.length + ' messages came in while you were sleeping', '');

  playMessages(overnight, 260, function () {
    showReplies(['morning everyone', 'sorry was sleeping', 'Ammi I reached, all good'], function (i, text) {
      clearReplies();
      let id = addMine(text, false);
      setTimeout(function () {
        markSeen(id);
        playMessages([
          ['Ammi', 'Alhamdulillah. Have breakfast okay', ''],
          ['Hamza', 'he lives', '']
        ], 900, function () {
          unlock();
        });
      }, 1200);
    });
  });
}

function scene1() {
  let lahore = formatMinutes(lahoreMinutes());
  playMessages([
    ['Ammi', 'Did you eat?', ''],
    ['Ammi', 'Okay beta I am going to sleep, it is ' + lahore + ' here', ''],
    ['Abbu', 'Good night. Allah hafiz', '']
  ], 900, function () {
    showReplies(['wait can we call', 'yes I ate', 'good night Ammi'], function (i, text) {
      clearReplies();
      addMine(text, false);
      waitedCount++;
      setTimeout(function () {
        addMessage('system', 'Ammi last seen today at ' + lahore, '');
        setTimeout(function () {
          addMessage('system', 'Delivered. Everyone is asleep.', '');
          unlock();
        }, 1500);
      }, 1200);
    });
  });
}

let dimLevel = 0;
let dimTimer;
let lateReplies = 0;

function scene2() {
  for (let i = 1; i <= msgCount; i++) {
    markSeen(i);
  }
  playMessages([
    ['system', 'Everyone just saw your messages', ''],
    ['Ammi', 'Sorry beta I was sleeping. We can call now', ''],
    ['Abbu', 'Good morning', ''],
    ['Khala', 'Did he eat dinner?', ''],
    ['Ammi', 'Hello?', ''],
    ['Sana', 'just call him', ''],
    ['Hamza', 'watch he falls asleep mid convo', '']
  ], 450, function () {
    dimLevel = 0;
    lateReplies = 0;
    dimTimer = setInterval(function () {
      dimLevel = dimLevel + 0.02;
      chat.style.opacity = 1 - dimLevel;
      if (dimLevel >= 0.9) {
        clearInterval(dimTimer);
        clearReplies();
        chat.style.opacity = 1;
        addMessage('system', 'You fell asleep halfway through typing.', '');
        unlock();
      }
    }, 150);
    lateReply(['ok I am up, calling now', 'give me 5 min', 'so tired, tomorrow?']);
  });
}

function lateReply(options) {
  showReplies(options, function (i, text) {
    addMine(text, true);
    lateReplies++;
    dimLevel = dimLevel - 0.35;
    if (dimLevel < 0) {
      dimLevel = 0;
    }
    chat.style.opacity = 1 - dimLevel;

    let left = [];
    for (let j = 0; j < options.length; j++) {
      if (j != i) {
        left.push(options[j]);
      }
    }

    if (lateReplies === 3) {
      clearInterval(dimTimer);
      clearReplies();
      chat.style.opacity = 1;
      playMessages([['Ammi', 'Go sleep beta, we will talk tomorrow.', '']], 700, function () {
        unlock();
      });
    } else {
      lateReply(left);
    }
  });
}

let floodTimer;
let flood = [
  ['Sana', 'MEHNDI PICS', ''],
  ['Sana', '', 'photo'],
  ['Sana', '', 'photo'],
  ['Hamza', '', 'voice'],
  ['Khala', 'Is he not coming online?', ''],
  ['Ammi', 'He is sleeping, its 3 am there', ''],
  ['Sana', 'hes missing everything', ''],
  ['Abbu', 'Forwarded: dance video', ''],
  ['Hamza', 'they made me dance again', ''],
  ['Sana', '', 'photo'],
  ['Khala', 'Next time you are coming for the wedding, thats final', '']
];

function scene3() {
  facedown.className = 'show';
  document.getElementById('fdTime').textContent = formatMinutes(sceneMinutes[3]);
  let i = 0;
  let unread = 0;
  floodTimer = setInterval(function () {
    if (i >= flood.length) {
      clearInterval(floodTimer);
      return;
    }
    addMessage(flood[i][0], flood[i][1], flood[i][2]);
    missedCount++;
    unread++;
    notif.textContent = unread + ' new messages in Family';
    i++;
  }, 700);
}

function showPeekReplies() {
  if (unlocked || scene != 3) {
    return;
  }
  showReplies(['omg it looks amazing', 'wish I was there', 'zzz'], function (i, text) {
    addMine(text, true);
    clearReplies();
    facedown.className = 'show';
    unlock();
  });
}

document.getElementById('peek').addEventListener('click', function () {
  if (scene != 3) {
    return;
  }
  facedown.className = '';
  showPeekReplies();
});

function scene4() {
  clearInterval(floodTimer);
  facedown.className = '';
  clearReplies();

  let summary = [
    ['system', 'You sent ' + sentCount + ' messages today.', ''],
    ['system', waitedCount + ' of them sat there until someone woke up.', ''],
    ['system', 'You slept through ' + missedCount + ' messages.', '']
  ];

  if (nowUnix > 0) {
    let lahoreNow = Math.floor((nowUnix + awayOffset) / 60);
    let hereNow = Math.floor((nowUnix + homeOffset) / 60);
    let line = 'Right now its about ' + formatMinutes(hereNow - Math.floor(hereNow / 1440) * 1440) + ' here and ' + formatMinutes(lahoreNow - Math.floor(lahoreNow / 1440) * 1440) + ' in Lahore.';
    if (isAwake(hourOf(lahoreNow - Math.floor(lahoreNow / 1440) * 1440))) {
      line = line + ' They are up, good time to text.';
    } else {
      line = line + ' They are asleep, so it would just wait.';
    }
    summary.push(['system', line, '']);
  }

  if (weatherLoaded) {
    summary.push(['Khala', 'It is ' + Math.floor(awayTemp + 0.5) + '° and ' + weatherWords(awayCode) + ' here today. How is the cold there??', '']);
  }

  playMessages(summary, 900, function () {
    showReplies(['Call Ammi'], function () {
      clearReplies();
      addMine('calling...', true);
      setTimeout(function () {
        addMessage('Ammi', 'Finally! Assalam o alaikum beta.', '');
      }, 1500);
    });
  });
}

function goScene(n) {
  scene = n;
  unlocked = false;
  clearReplies();
  chat.style.opacity = 1;
  cue.textContent = 'Reply to keep going';
  cue.className = '';
  updateClocks();

  if (n === 1) {
    facedown.className = '';
    scene1();
  }
  if (n === 2) {
    scene2();
  }
  if (n === 3) {
    cue.textContent = 'Your phone keeps buzzing';
    scene3();
  }
  if (n === 4) {
    cue.textContent = 'That was the day';
    scene4();
  }
}

let viewport = document.getElementById('viewport');
let world = document.getElementById('world');
let stage = document.getElementById('stage');
let phone = document.getElementById('phone');
let panels = document.getElementsByClassName('panel');
let W = 0;
let pos = 0;
let target = 0;
let pressedPhone = false;

function phoneLeft(n) {
  if (window.innerWidth > 800) {
    return n * W + W * 0.5 - 198;
  }
  return n * W + W * 0.1;
}

function buildWorld() {
  W = window.innerWidth;
  world.style.width = (5 * W) + 'px';
  for (let i = 0; i < panels.length; i++) {
    panels[i].style.left = (i * W) + 'px';
    panels[i].style.width = W + 'px';
  }
  pos = target;
  if (target != scene * W) {
    target = (scene + 1) * W;
  }
  stage.style.left = phoneLeft(Math.floor(target / W + 0.5)) + 'px';
}

buildWorld();
window.addEventListener('resize', buildWorld);


function blocked() {
  cue.textContent = 'Reply to them first';
  cue.className = 'shake';
  setTimeout(function () {
    cue.className = '';
  }, 400);
}

function nextScreen() {
  if (scene === 4 || target != scene * W) {
    return;
  }
  if (unlocked === false || busy === true) {
    blocked();
    return;
  }
  let ghost = document.getElementById('ghost-' + scene);
  ghost.innerHTML = phone.innerHTML;
  ghost.className = 'phone ghost show';
  stage.style.left = phoneLeft(scene + 1) + 'px';
  target = (scene + 1) * W;
  cue.textContent = 'Moving on';
  cue.className = '';
}

stage.addEventListener('mousedown', function () {
  pressedPhone = true;
});

viewport.addEventListener('click', function () {
  if (pressedPhone) {
    pressedPhone = false;
    return;
  }
  nextScreen();
});

function animate() {
  pos = pos + (target - pos) * 0.05;
  world.style.transform = 'translateX(' + (-pos) + 'px)';

  let p = pos / W;
  let i = Math.floor(p);
  if (i > 3) {
    i = 3;
  }
  let mins = sceneMinutes[i] + (sceneMinutes[i + 1] - sceneMinutes[i]) * (p - i);
  document.getElementById('timeHere').textContent = formatMinutes(mins);
  document.getElementById('timeThere').textContent = formatMinutes(mins + hoursAhead() * 60);

  if (scene < 4 && target === (scene + 1) * W && pos > target - 3) {
    pos = target;
    goScene(scene + 1);
  }
  requestAnimationFrame(animate);
}

loadWeather(43.59, -79.64, true);
loadWeather(31.55, 74.34, false);
updateClocks();
scene0();
animate();
