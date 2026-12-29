const $ = (id) => document.getElementById(id);
const api = window.launcher;
let user = null, busy = false;

const print = (m) => { $('log').textContent += m + '\n'; $('log').scrollTop = $('log').scrollHeight; };
function render() {
  $('user').textContent = user ? `${user.name}${user.mock ? ' (테스트용, 서버 접속 불가)' : ''}` : '로그인 필요';
  $('login').hidden = $('mock').hidden = !!user;
  $('logout').hidden = !user;
  for (const id of ['login', 'mock', 'logout']) $(id).disabled = busy;
  $('play').disabled = busy || !user;
}
async function run(fn, done) {
  busy = true; render();
  const r = await fn(); // 오류 내용은 로그 창에 표시됨
  if (!r.error) done(r.data);
  busy = false; render();
}

api.onLog(print);
$('login').onclick = () => run(api.login, (u) => { user = u; });
$('mock').onclick = () => run(api.mock, (u) => { user = u; });
$('logout').onclick = () => run(api.logout, () => { user = null; });
$('play').onclick = () => run(api.play, () => {});
$('theme').onclick = () => document.documentElement.classList.toggle('light');
api.info().then((r) => {
  if (r.error) return print(r.error);
  $('name').textContent = r.data.serverName;
  $('address').textContent = r.data.serverAddress;
  if (!r.data.hasClientId) print('Azure Client ID 미설정: 테스트 로그인을 사용하세요');
});
