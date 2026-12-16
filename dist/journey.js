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
    if(!paused&&!document.hidden&&chapter>0&&chapter<5){
      elapsed+=Math.max(0,Math.min(now-last,200))*speeds[speedIndex];travel();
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
