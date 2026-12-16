(() => {
  const $=id=>document.getElementById(id);
  const captions=["The invitation","The moonlit meadow","First light","Your letter"];
  const shots=[
    {label:"Under the moon",title:"The moonlit meadow",line:"Walk a little closer, meri chanda.",button:"Follow the light",duration:16000},
    {label:"At daybreak",title:"First light",line:"There’s something I saved for you.",button:"Open your letter",duration:14000}
  ];
  let chapter=0,elapsed=0,last=0,paused=false;
  const tracks=Array.from($("tracks").children);
  const prefersQuiet=matchMedia("(prefers-reduced-motion: reduce)");
  function setChapter(n){
    chapter=n;elapsed=0;last=performance.now();paused=prefersQuiet.matches;
    document.body.classList.toggle("sunlit",n>=2);
    document.body.classList.toggle("walking",n===1||n===2);
    document.body.classList.toggle("reading",n===3);
    $("welcome").hidden=n!==0;$("walk").hidden=n!==1&&n!==2;$("letter").hidden=n!==3;
    $("count").textContent="0"+(n+1);$("caption").textContent=captions[n];
    tracks.forEach((track,i)=>track.classList.toggle("on",i<=n));
    window.garden.phase(n);window.garden.pause(paused);
    if(n===1||n===2){
      const shot=shots[n-1];
      $("timeLabel").textContent=shot.label;$("walkTitle").textContent=shot.title;
      $("walkLine").textContent=shot.line;$("next").textContent=shot.button;
      $("pause").textContent=paused?"Resume walk":"Pause walk";
      $("pause").setAttribute("aria-pressed",String(paused));
      $("walk").getAnimations().forEach(a=>{a.cancel();a.play()});
      $("walkTitle").focus({preventScroll:true});
    }else if(n===3)$("letter").querySelector("h2").focus({preventScroll:true});
    else $("begin").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  $("begin").onclick=()=>setChapter(1);
  $("next").onclick=()=>setChapter(Math.min(3,chapter+1));
  $("replay").onclick=()=>setChapter(0);
  $("pause").onclick=()=>{
    paused=!paused;window.garden.pause(paused);
    $("pause").textContent=paused?"Resume walk":"Pause walk";$("pause").setAttribute("aria-pressed",String(paused));
  };
  function tick(now){
    if(!paused&&!document.hidden&&(chapter===1||chapter===2)){
      elapsed+=Math.min(now-last,250);
      if(elapsed>=shots[chapter-1].duration)setChapter(chapter+1);
    }
    last=now;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  // A small original music-box score. Each note rings into a short stereo echo.
  let audio, gain, delay, running=false, timer, beat=0,nextNote=0;
  const tune=[74,0,81,78,0,76,73,0,71,0,78,74,0,73,69,0,67,74,0,78,76,0,74,0,69,73,76,0,81,0,78,0];
  function note(midi,start,volume,length,pan){
    const env=audio.createGain(),osc=audio.createOscillator(),partial=audio.createOscillator(),harm=audio.createGain();
    const stereo=audio.createStereoPanner();
    osc.frequency.value=440*Math.pow(2,(midi-69)/12);partial.frequency.value=osc.frequency.value*2.002;
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(volume,start+.024);
    env.gain.exponentialRampToValueAtTime(.0001,start+length);
    stereo.pan.value=pan;osc.connect(env);partial.connect(harm);harm.gain.value=.19;harm.connect(env);
    env.connect(stereo);stereo.connect(gain);stereo.connect(delay);
    osc.start(start);partial.start(start);osc.stop(start+length+.02);partial.stop(start+length+.02);
    osc.onended=()=>{osc.disconnect();partial.disconnect();env.disconnect();harm.disconnect();stereo.disconnect()};
  }
  function schedule(){
    if(!running)return;
    if(nextNote<audio.currentTime)nextNote=audio.currentTime+.05;
    while(nextNote<audio.currentTime+.3){
      const id=beat%32,midi=tune[id];
      if(midi)note(midi,nextNote,.12,2.1,Math.sin(id*.9)*.35);
      if(id%8===0){
        const root=[50,47,43,45][id/8];
        [0,7,12].forEach((interval,i)=>note(root+interval,nextNote+i*.115,.056,3.8,(i-1)*.4));
      }
      beat++;nextNote+=.42;
    }
  }
  async function sound(){
    if(!audio){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio){$("soundText").textContent="Audio unavailable";return}
      audio=new Audio();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
      delay=audio.createDelay();delay.delayTime.value=.37;
      const wet=audio.createGain();wet.gain.value=.23;delay.connect(wet);wet.connect(gain);
    }
    if(audio.state==="suspended")await audio.resume();
    running=!running;gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(running?.42:0,audio.currentTime,.11);
    clearInterval(timer);
    if(running){nextNote=audio.currentTime+.06;schedule();timer=setInterval(schedule,110)}
    $("soundText").textContent=running?"Sound on":"Sound off";$("sound").setAttribute("aria-pressed",String(running));
  }
  $("sound").onclick=()=>sound().catch(()=>{$("soundText").textContent="Audio unavailable"});
})();
