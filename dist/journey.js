(() => {
  const $=id=>document.getElementById(id);
  const chapters=[
    ["The invitation",""],["Moonflower valley","Under the moon"],
    ["The rose meadow","Among the cosmos"],["The lavender ridge","Above the wildflowers"],
    ["The golden clearing","At first light"],["Your letter",""]
  ];
  const tracks=Array.from($("tracks").children);
  const quiet=matchMedia("(prefers-reduced-motion: reduce)");
  const duration=110000, speeds=[1,2,4], garden=window.garden;
  let chapter=0,elapsed=0,last=0,speedIndex=0,paused=false,previousMetre=-1;
  function display(n){
    const walking=n>0 && n<5;
    chapter=n;garden.phase(n);
    document.body.classList.toggle("walking",walking);
    document.body.classList.toggle("reading",n===5);
    $("welcome").hidden=n!==0;$("walk").hidden=!walking;$("letter").hidden=n!==5;
    $("count").textContent="0"+(n+1);$("caption").textContent=chapters[n][0];
    tracks.forEach((track,i)=>track.classList.toggle("on",i<=n));
    if(walking){
      $("walkTitle").textContent=chapters[n][0];$("timeLabel").textContent=chapters[n][1];
      if(n===1)$("walkTitle").focus({preventScroll:true});
    }else if(n===5)$("letter").querySelector("h2").focus({preventScroll:true});
    else $("begin").focus({preventScroll:true});
    if(!walking)window.scrollTo(0,0);
  }
  function setPause(value){
    paused=value;garden.pause(value);last=performance.now();
    $("pause").textContent=paused?"Resume walk":"Pause walk";
    $("pause").setAttribute("aria-pressed",String(paused));
  }
  function travel(){
    const part=Math.min(1,elapsed/duration);
    garden.position(part);
    const metre=Math.floor(part*garden.length);
    if(previousMetre!==metre){
      $("distance").textContent=metre+" / "+garden.length+" m";previousMetre=metre;
    }
    const next=part>=1?5:1+Math.floor(part*4);
    if(next!==chapter)display(next);
  }
  $("begin").onclick=async()=>{
    if(!musicOff && song.paused)playSong();
    $("begin").disabled=true;
    try{await garden.ready;} finally {$("begin").disabled=false;}
    elapsed=0;speedIndex=0;$("speed").textContent="1× speed";
    $("overlook").hidden=!quiet.matches;
    setPause(quiet.matches);travel();
  };
  $("replay").onclick=()=>{elapsed=0;garden.position(0);setPause(false);display(0);};
  $("speed").onclick=()=>{
    speedIndex=(speedIndex+1)%speeds.length;
    $("speed").textContent=speeds[speedIndex]+"× speed";
  };
  $("pause").onclick=()=>setPause(!paused);
  $("overlook").onclick=()=>{elapsed=duration*chapter/4;travel();};
  document.addEventListener("visibilitychange",()=>{last=performance.now();});
  function tick(now){
    showLyric();
    if(!paused&&!document.hidden&&chapter>0&&chapter<5){
      elapsed+=Math.max(0,Math.min(now-last,200))*speeds[speedIndex];travel();
    }
    last=now;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const song=$("song");
  const lyric=$("lyric"), line=lyric.querySelector("span");
  const lyricTrack=$("lyrics").track;
  lyricTrack.mode="hidden";
  function showLyric(){
    const cue=lyricTrack.activeCues?.[0];
    const visible=chapter>0 && chapter<5 && !song.paused && cue;
    lyric.hidden=!visible;
    if(!visible)return;
    if(line.textContent!==cue.text)line.textContent=cue.text;
    const fade=Math.max(0,Math.min(1,(song.currentTime-cue.startTime)/.42,(cue.endTime-song.currentTime)/.55));
    lyric.style.opacity=fade;
    if(!quiet.matches)lyric.style.transform="translateY("+((1-fade)*7)+"px)";
  }
  let musicOff=false;
  song.volume=.55;
  function updateSound(){
    const playing=!song.paused && !song.error;
    $("soundText").textContent=song.error?"Audio unavailable":playing?"Sound on":"Sound off";
    $("sound").setAttribute("aria-pressed",String(playing));
    $("sound").title=playing?"Pause Apocalypse by Cigarettes After Sex":"Play Apocalypse by Cigarettes After Sex";
  }
  function playSong(){
    // Begin calls this directly within its click event for browsers that
    // need a user gesture before the first audible playback.
    song.play().catch(updateSound);
  }
  for(const event of ["playing","pause","error"])song.addEventListener(event,updateSound);
  $("sound").onclick=()=>{
    musicOff=!song.paused;
    if(musicOff)song.pause();else playSong();
  };
  updateSound();
  playSong();
})();
