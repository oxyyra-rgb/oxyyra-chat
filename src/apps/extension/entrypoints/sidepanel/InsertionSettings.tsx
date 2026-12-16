import {useEffect,useRef,useState} from 'react';
import {Keyboard} from 'lucide-react';
import SettingsSelect from '../../../dashboard/app/settings/settings-select';
import {normalizeTypingSpeed,TYPING_SPEED_KEY,TYPING_SPEEDS,type TypingSpeed} from '../../lib/typing-speed';

export default function InsertionSettings({disabled=false}:{disabled?:boolean}){
  const [speed,setSpeed]=useState<TypingSpeed>(0),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const pending=useRef(false);
  useEffect(()=>{
    let active=true;
    void chrome.storage.local.get(TYPING_SPEED_KEY).then(saved=>{if(active)setSpeed(normalizeTypingSpeed(saved[TYPING_SPEED_KEY]));})
      .catch(()=>{if(active)setError('Could not load typing speed. Choose a speed to save it.');}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);
  async function choose(value:string){
    if(pending.current)return;pending.current=true;setSaving(true);setError('');
    const next=normalizeTypingSpeed(Number(value));
    try{await chrome.storage.local.set({[TYPING_SPEED_KEY]:next});setSpeed(next);}
    catch{setError('Could not save typing speed. Please try again.');}
    finally{pending.current=false;setSaving(false);}
  }
  return <section className="preferences-group insertion-settings" aria-label="Text insertion settings">
    <div className="preferences-heading"><Keyboard size={15}/><h2>Text insertion</h2></div>
    <div className="setting-row"><span>Typing speed</span><SettingsSelect label="Typing speed" value={speed} onChange={value=>void choose(value)} disabled={disabled||loading||saving} menuClassName="extension-options" menuWidth={180}>
      {TYPING_SPEEDS.map(value=><option key={value} value={value}>{value===0?'Fastest':`${value} WPM`}</option>)}
    </SettingsSelect></div>
    <p className="reader-hint">{saving?'Saving…':'Approximate words per minute. Applies to your next insert. Esc stops typing.'}</p>
    {error&&<p className="ai-setup-selector-error" role="alert">{error}</p>}
  </section>;
}
