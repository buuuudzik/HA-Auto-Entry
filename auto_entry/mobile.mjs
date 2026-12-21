// One notification cycle per entrance. Only feedback from the gate or lock
// can confirm success. Nothing here issues actuator commands.
export function checkAlerts(raw) {
  const {enabled, close, android, ios, start, success, failure, seconds, sources} = raw;
  const list = xs => Array.isArray(xs) && xs.length <= 32 &&
    xs.every(x => typeof x === "string" && /^notify\.mobile_app_[a-z0-9_]+$/.test(x));
  if (![enabled,close,success,failure].every(v => typeof v === "boolean") ||
      !["motion","request","off"].includes(start) ||
      !Number.isInteger(seconds) || seconds < 1 || seconds > 86400 ||
      !list(android) || !list(ios) || ios.some(x=>android.includes(x)) ||
      !Array.isArray(sources) || sources.some(x=>!["manual","geo","schedule"].includes(x)) ||
      ((enabled || close) && !(android.length + ios.length)) ||
      (enabled && (!sources.length ||
        (start === "off" && !success && !failure))))
    throw Error("Invalid mobile notifications");
  return {enabled, close, android:[...new Set(android)], ios:[...new Set(ios)],
    start,success,failure,seconds,sources:[...new Set(sources)]};
}

const patterns = {
  start: "0, 180, 160, 180, 160, 180",
  success: "0, 300",
  failure: "0, 1500",
};

export function mobileAlerts(call,log) {
  const expiry = new Map();
  function deliver(entry,id,body) {
    // A missing mobile service must never interrupt control or cause a retry.
    try {
      return Promise.resolve(call({domain:"notify",service:id.slice(7),service_data:body}))
        .catch(()=>log(entry,"notify.error",{target:id}));
    } catch {
      log(entry,"notify.error",{target:id});
      return Promise.resolve();
    }
  }
  function closeProblem(e,message,now,retryAt) {
    const cfg=e.control.mobileAlerts;
    const tag="ae-"+e.id+"-close-failure";
    const seconds=retryAt>now ? Math.max(1,Math.floor((retryAt-now)/1000)-2) : 180;
    const body={title:e.name,message};
    log(e.id,"notify.closeProblem",{message,seconds});
    function android(timeout) {
      for (const id of cfg.android)
        void deliver(e.id,id,{...body,data:{tag,timeout,ttl:0,priority:"high",alert_once:true,
          importance:"high",channel:"AutoEntry failure",vibrationPattern:patterns.failure}});
    }
    android(seconds);
    for (const id of cfg.ios)
      void deliver(e.id,id,{...body,data:{tag,push:{sound:"default"}}});
    return {
      expires:now+seconds*1000,
      // A retry can be scheduled later, e.g. when a beam clears. Shorten by
      // clearing the tag locally, extend silently only if Android would expire first.
      reschedule(time, next) {
        if (!next || next<=time+2000 || time>=this.expires) return;
        const end=next-2000;
        if (end>this.expires+999) android(Math.ceil((end-time)/1000));
        this.expires=end;
      },
      clear() {
        for (const id of [...cfg.android,...cfg.ios])
          void deliver(e.id,id,{message:"clear_notification",data:{tag}});
      },
    };
  }
  function start(e,row,now,source,t) {
    const cfg=e.control?.mobileAlerts;
    if (!cfg?.enabled || !cfg.sources.includes(source)) return;
    const gate=e.type==="gate";
    const complete=r=>gate ? r.state==="opened" : ["open","unlocked"].includes(r.lock);
    if (complete(row)) return;
    const until=now+cfg.seconds*1000;
    let began=false, done=false;
    function emit(stage,text) {
      const tag="ae-"+e.id+"-open-"+stage;
      const body={title:e.name,message:text};
      log(e.id,"notify."+stage,{source});
      for (const id of cfg.android) {
        void deliver(e.id,id,{...body,data:{tag,timeout:180,ttl:0,priority:"high",
          importance:stage==="start"?"default":"high",
          channel:"AutoEntry "+stage, vibrationPattern:patterns[stage]}});
      }
      for (const id of cfg.ios) {
        const key=id+":"+tag;
        clearTimeout(expiry.get(key));
        void deliver(e.id,id,{...body,data:{tag,push:{sound:"default"}}});
        const timer=setTimeout(()=>{
          expiry.delete(key);
          void deliver(e.id,id,{message:"clear_notification",data:{tag}});
        },180000);
        timer.unref();
        expiry.set(key,timer);
      }
    }
    function fail() {
      if (!done && cfg.failure) emit("failure",t("alertUnconfirmed"));
      done=true;
    }
    if (cfg.start==="request") emit("start",t(gate?"alertOpenRequest":"alertUnlockRequest"));
    return {
      fail,
      update(r,time) {
        if (done) return true;
        if (complete(r) && time<=until) {
          if (cfg.success) emit("success",t(gate?"opened":"unlocked"));
          done=true;
        } else if (time>=until || (!gate && r.lock==="jammed")) fail();
        else if (!began && cfg.start==="motion" &&
            (gate ? r.state==="opening" && r.closed===false : ["unlocking","opening"].includes(r.lock))) {
          began=true;
          emit("start",t(gate?"opening":"unlocking"));
        }
        return done;
      }
    };
  }
  return {start, closeProblem, stop(){
    for (const timer of expiry.values()) clearTimeout(timer);
    expiry.clear();
  }};
}
