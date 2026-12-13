const $ = id => document.getElementById(id);
const make = (file, title, mood) => ({ title, mood, src: `songs/${file}.mp3`, cover: `covers/${file}.svg`, id: file });
const songs = [
  make('monsoon-window', 'Monsoon Window', 'Slow and rainy'),
  make('marigold-road', 'Marigold Road', 'Bright and upbeat'),
  make('night-local', 'Night Local', 'Late train home'),
  make('chai-break', 'Chai Break', 'Easy and warm'),
  make('hill-fort', 'Hill Fort', 'Fast and open'),
  make('last-lamp', 'Last Lamp', 'Quiet, for sleeping')
];
const audio = new Audio();
let current = 0, shuffle = false, repeat = false, seeking = false;
let liked = [];
try { liked = JSON.parse(localStorage.getItem('echoverse-likes')) || []; } catch {}

const time = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

function render() {
  const query = $('search').value.trim().toLowerCase();
  $('list').replaceChildren(...songs.flatMap((song, i) => {
    if (!song.title.toLowerCase().includes(query)) return [];
    const li = document.createElement('li');
    li.className = i === current ? 'active' : '';
    li.innerHTML = '<button class="song"><img alt=""><span><b></b><small></small></span></button><button class="like"></button>';
    li.querySelector('img').src = song.cover;
    li.querySelector('b').textContent = song.title;
    li.querySelector('small').textContent = i === current && !audio.paused ? 'Now playing' : song.mood;
    li.querySelector('.song').onclick = () => i === current ? toggle() : load(i, true);
    const like = li.querySelector('.like');
    const on = liked.includes(song.id);
    like.textContent = on ? '♥' : '♡';
    like.setAttribute('aria-pressed', on);
    like.setAttribute('aria-label', `Like ${song.title}`);
    like.onclick = () => {
      liked = on ? liked.filter(id => id !== song.id) : [...liked, song.id];
      try { localStorage.setItem('echoverse-likes', JSON.stringify(liked)); } catch {}
      render();
    };
    return [li];
  }));
  if (!$('list').children.length) $('list').textContent = 'No songs match. Try another name.';
}

function load(i, autoplay) {
  current = i;
  const song = songs[i];
  audio.src = song.src;
  $('title').textContent = song.title;
  $('mood').textContent = song.mood;
  $('art').src = song.cover;
  $('seek').value = 0;
  $('now').textContent = $('total').textContent = '0:00';
  if (autoplay) play();
  render();
}

function play() {
  audio.play().catch(e => { if (e.name !== 'AbortError') $('mood').textContent = 'This file could not be played.'; });
}
const toggle = () => audio.paused ? play() : audio.pause();

function step(dir) {
  let i = (current + dir + songs.length) % songs.length;
  if (shuffle && songs.length > 1) {
    do i = Math.floor(Math.random() * songs.length); while (i === current);
  }
  load(i, true);
}

function sync() {
  const on = !audio.paused;
  document.body.classList.toggle('playing', on);
  $('play').textContent = on ? '⏸\uFE0E' : '▶\uFE0E';
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  render();
}
audio.onplay = audio.onpause = sync;
audio.onended = () => repeat ? play() : step(1);
audio.onloadedmetadata = () => $('total').textContent = time(audio.duration);
audio.ontimeupdate = () => {
  $('now').textContent = time(audio.currentTime);
  if (!seeking && audio.duration) $('seek').value = audio.currentTime / audio.duration * 100;
};

$('seek').oninput = () => seeking = true;
$('seek').onchange = () => {
  if (audio.duration) audio.currentTime = $('seek').value / 100 * audio.duration;
  seeking = false;
};
$('volume').oninput = () => audio.volume = $('volume').value;
$('play').onclick = toggle;
$('next').onclick = () => step(1);
$('prev').onclick = () => audio.currentTime > 3 ? audio.currentTime = 0 : step(-1);
$('shuffle').onclick = e => e.target.setAttribute('aria-pressed', shuffle = !shuffle);
$('repeat').onclick = e => e.target.setAttribute('aria-pressed', repeat = !repeat);
$('search').oninput = render;
$('files').onchange = e => {
  const first = songs.length;
  for (const f of e.target.files) {
    songs.push({ title: f.name.replace(/\.[^.]+$/, ''), mood: 'Your song', src: URL.createObjectURL(f), cover: 'covers/night-local.svg', id: f.name });
  }
  e.target.value = '';
  if (songs.length > first) { $('search').value = ''; load(first, true); }
};
document.addEventListener('keydown', e => {
  if (e.target.closest('input, button')) return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.code === 'ArrowRight') step(1);
  if (e.code === 'ArrowLeft') step(-1);
});

// Personal songs: kept on this computer only. A song is hidden if its file is missing.
[['blinding lights', 'Blinding Lights', 'blinding-lights'],
 ['goth', 'Goth', 'goth'],
 ['heros tonight', 'Heroes Tonight', 'heros-tonight'],
 ['on & on', 'On & On', 'on-and-on'],
 ['shararat', 'Shararat', 'shararat'],
 ['kids', 'Kids', 'kids']
].forEach(([file, title, art]) => {
  const song = { title, mood: 'My favourite', id: file, src: `songs/${encodeURIComponent(file)}.mp3`, cover: `covers/${art}.svg` };
  songs.push(song);
  const probe = new Audio();
  probe.preload = 'metadata';
  probe.onerror = () => {
    const i = songs.indexOf(song);
    songs.splice(i, 1);
    if (i < current) current--;
    else if (i === current) load(0, false);
    render();
  };
  probe.src = song.src;
});

audio.volume = $('volume').value;
load(0, false);
