'use strict';

// 1. Configuration and state
const messages = [
  'စိတ်ဆိုးနေတုန်းလား? 🥺',
  'တကယ်ကြီး စိတ်ဆိုးနေတာလား? 😭',
  'မချော့တတ်တော့ဘူးနော် 🥹',
  'ခွင့်လွှတ်ပေးပါနော် 💗',
  'Just say No please! 🥺',
  'အပြုံးလေး ပြန်မြင်ချင်လို့ပါ 💕',
  'အများကြီးချစ်တယ်နော် ❤️',
  'စိတ်မဆိုးပါနဲ့တော့နော် 🥹'
];
const gifs = Array.from({ length: 9 }, (_, i) =>
  `assets/gifs/${String(i + 1).padStart(2, '0')}.gif`
);
const positions = [
  [18, 28], [50, 28], [82, 28],
  [18, 72], [50, 72], [82, 72]
];
const $ = id => document.getElementById(id);
const yes = $('yes');
const no = $('no');
const reaction = $('reaction');
const question = $('question');
const music = $('music');
const recipient = (new URLSearchParams(location.search)
  .get('name') || '').trim().slice(0, 40);
const MAX_YES_CLICKS = 10;
let count = 0;
let position = 1;
let finished = false;

// 2. GIF preloading and fallback
const preloaded = gifs.map(src => {
  const img = new Image();
  img.src = src;
  return img;
});
function showFallback() {
  reaction.hidden = true;
  $('fallback').hidden = false;
}
reaction.addEventListener('error', showFallback);
if (reaction.complete && !reaction.naturalWidth) showFallback();
function showReaction(index) {
  reaction.hidden = false;
  $('fallback').hidden = true;
  reaction.src = gifs[index];
  if (reaction.complete && !reaction.naturalWidth) showFallback();
}
function updateQuestion() {
  const step = count % messages.length;
  question.textContent = finished
    ? 'Yay! ချစ်တယ်နော် 💗'
    : (recipient && count === 0 ? recipient + ' ရေ၊ ' : '') + messages[step];
  showReaction(finished ? 8 : step);
}

// 3. Move Yes to a different position on every click
function moveYes() {
  const choices = positions.map((_, i) => i)
    .filter(i => i !== position);
  position = choices[Math.floor(Math.random() * choices.length)];
  const [x, y] = positions[position];
  yes.style.left = x + '%';
  yes.style.top = y + '%';
}
function resizeButtons() {
  yes.style.setProperty('--yes-scale', Math.max(.86, 1 - count * .02));
  no.style.width = Math.min(100, 36 + count * 8) + '%';
  no.style.minHeight = Math.min(86, 48 + count * 5) + 'px';
  no.style.fontSize = Math.min(26, 16 + count) + 'px';
}
yes.addEventListener('click', () => {
  if (finished || count >= MAX_YES_CLICKS) return;
  count++;
  moveYes();
  resizeButtons();
  updateQuestion();

  if (count >= MAX_YES_CLICKS) {
    yes.hidden = true;
    $('arena').hidden = true;
    no.focus({ preventScroll: true });
  }
});

// 4. Ending
no.addEventListener('click', () => {
  if (finished) return;
  finished = true;
  updateQuestion();
  $('game').hidden = true;
  $('ending').hidden = false;
  celebrate();
  $('ending').focus({ preventScroll: true });
});

// 5. Floating hearts and celebration
function createHearts() {
  for (let i = 0; i < 16; i++) {
    const el = document.createElement('span');
    el.className = 'heart';
    el.textContent = '♡';
    el.style.left = Math.random() * 100 + '%';
    el.style.fontSize = 14 + Math.random() * 24 + 'px';
    el.style.animationDuration = 7 + Math.random() * 9 + 's';
    el.style.animationDelay = -Math.random() * 12 + 's';
    $('hearts').appendChild(el);
  }
}
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 40; i++) {
    const el = document.createElement('span');
    el.className = 'confetti';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = ['♥', '✦', '♡'][i % 3];
    el.style.left = Math.random() * 100 + '%';
    el.style.color = ['#e95d83', '#e7b44e', '#9279cd'][i % 3];
    el.style.animationDelay = Math.random() * .6 + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
}

// 6. Original soft synthesized melody
let audio;
let timer = null;
const tune = [261.63, 329.63, 392, 440, 392, 329.63,
              293.66, 349.23, 440, 392, 349.23, 293.66];
function playTune() {
  if (!audio || audio.state !== 'running') return;
  tune.forEach((hz, i) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + i * .42;
    oscillator.type = 'sine';
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.035, t + .05);
    gain.gain.exponentialRampToValueAtTime(.001, t + .39);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(t);
    oscillator.stop(t + .41);
  });
}
music.addEventListener('click', async () => {
  music.disabled = true;
  try {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
      await audio.close();
      audio = null;
      music.textContent = '♫ Music off';
      music.setAttribute('aria-pressed', 'false');
    } else {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Audio unavailable');
      audio = new Audio();
      await audio.resume();
      playTune();
      timer = setInterval(playTune, 5200);
      music.textContent = '♫ Music on';
      music.setAttribute('aria-pressed', 'true');
    }
  } catch (error) {
    clearInterval(timer);
    timer = null;
    if (audio && audio.state !== 'closed') {
      try { await audio.close(); } catch (_) {}
    }
    audio = null;
    music.textContent = 'Music unavailable';
    music.setAttribute('aria-pressed', 'false');
  } finally {
    music.disabled = false;
  }
});

// 7. Initialize
createHearts();
if (recipient) updateQuestion();
