// 투두, 일정, 목표 위젯이 같이 쓰는 실시간 연결.
// EventSource는 위젯마다 연결을 하나씩 잡아서, 브라우저 한도(서버당 6개)를 넘으면 나머지 위젯이 멈춘다.
// 파이어베이스 공식 라이브러리는 WebSocket을 써서 그 한도에 안 걸린다.
function listen(url,path,receive,pause){
  const V='https://www.gstatic.com/firebasejs/12.0.0/firebase-';
  Promise.all([import(V+'app.js'),import(V+'database.js')]).then(([a,d])=>{
    const db=d.getDatabase(a.initializeApp({databaseURL:url})),spot=d.ref(db,path);
    let stop=null,timer;
    const start=()=>{if(stop)return;d.goOnline(db);stop=d.onValue(spot,s=>receive(s.val()),e=>console.error(e))};
    const end=()=>{if(!stop)return;stop();stop=null;pause();d.goOffline(db)};
    // 안 보이는 탭은 1분 뒤 연결을 놓는다(무료 요금제는 동시 연결 100개까지). 다시 보면 새로 받아온다
    const watch=()=>{clearTimeout(timer);if(document.hidden)timer=setTimeout(end,60000);else start()};
    document.addEventListener('visibilitychange',watch);
    start();watch();
  },()=>{
    // 라이브러리를 못 받으면 예전 방식으로
    new EventSource(`${url}/${path}.json`).addEventListener('put',e=>{const m=JSON.parse(e.data);if(m.path==='/')receive(m.data)});
  });
}
