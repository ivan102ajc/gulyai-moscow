import {useEffect,useRef,useState} from 'react';
import {Volume2,VolumeX} from 'lucide-react';
export function Voice({cue,message}:{cue:string,message:string}){
 const [on,set]=useState(false),[failed,fail]=useState(false);
 const last=useRef(''),own=useRef<SpeechSynthesisUtterance|null>(null);
 function cancel(){if(own.current){own.current=null;window.speechSynthesis.cancel()}}
 function say(text:string){
  cancel();try{const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';own.current=u;
  u.onerror=()=>{if(own.current===u){own.current=null;fail(true);set(false)}};
  window.speechSynthesis.speak(u)}catch{fail(true);set(false)}
 }
 useEffect(()=>()=>cancel(),[]);
 useEffect(()=>{if(!on)return;if(!cue){cancel();last.current='';return}if(cue!==last.current){last.current=cue;say(message)}},[on,cue,message]);
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return null;
 return <><button aria-pressed={on} aria-label={on?'Выключить голос':'Включить голос'} onClick={()=>{fail(false);if(on){cancel();last.current=''}else{last.current=cue;say(message||'Голосовые подсказки включены')}set(!on)}}>{on?<Volume2/>:<VolumeX/>}Голос</button>{failed&&<small role="alert">Голос недоступен. Следите за картой.</small>}</>
}
