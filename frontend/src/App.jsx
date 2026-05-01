import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setField } from './store/index.js';
import axios from 'axios';
import { Send, Bot, User, Save, Search, FileText, MessageSquare } from 'lucide-react';

export default function App() {
  const dispatch = useDispatch();
  const form = useSelector((state) => state.form);
  const [chat, setChat] = useState([{ role: 'ai', text: 'Log interaction details here...' }]);
  const [input, setInput] = useState("");

  const handleSend = async () => {
    if (!input) return;
    setChat([...chat, { role: 'user', text: input }]);
    const currentInput = input; setInput("");
    try {
      const res = await axios.post('http://127.0.0.1:8001/chat', { message: currentInput });
      if (currentInput.toLowerCase().includes("dr.")) {
        const name = currentInput.split(/dr\./i)[1].trim().split(" ")[0];
        dispatch(setField({ field: 'hcpName', value: `Dr. ${name}` }));
      }
      setChat(prev => [...prev, { role: 'ai', text: res.data.response }]);
    } catch (e) { setChat(prev => [...prev, { role: 'ai', text: "Backend Error." }]); }
  };

  return (
    <div style={s.container}>
      {/* FORM SECTION */}
      <div style={s.left}>
        <h2 style={s.header}><FileText color="#2563eb" size={20}/> Log HCP Interaction</h2>
        <div style={s.section}>
          <label style={s.label}>HCP Name</label>
          <div style={s.inputBox}><input value={form.hcpName} onChange={(e)=>dispatch(setField({field:'hcpName', value:e.target.value}))} style={s.input} /><Search size={16} style={s.icon}/></div>
          <div style={{display:'flex', gap:10, marginTop:10}}>
            <div style={{flex:1}}><label style={s.label}>Date</label><input type="date" style={s.input} /></div>
            <div style={{flex:1}}><label style={s.label}>Type</label><select style={s.input}><option>Meeting</option></select></div>
          </div>
          <label style={s.label}>Topics Discussed</label>
          <textarea style={{...s.input, height:80}} placeholder="Enter notes..." />
          <div style={s.aiBox}><p style={{fontSize:11, color:'#2563eb', margin:0}}><b>AI Suggestion:</b> Schedule follow-up meeting in 2 weeks.</p></div>
          <button style={s.btn}><Save size={18}/> Save Interaction</button>
        </div>
      </div>
      {/* CHAT SECTION */}
      <div style={s.right}>
        <div style={s.chatHeader}><MessageSquare size={18}/> AI Assistant <span style={{fontSize:10, float:'right'}}>● Online</span></div>
        <div style={s.chatArea}>
          {chat.map((m, i) => (
            <div key={i} style={{...s.msg, alignSelf: m.role==='user'?'flex-end':'flex-start', background: m.role==='user'?'#2563eb':'#fff', color: m.role==='user'?'#fff':'#333'}}>
              <b style={{fontSize:9, display:'block'}}>{m.role.toUpperCase()}</b>{m.text}
            </div>
          ))}
        </div>
        <div style={s.chatIn}>
          <input value={input} onChange={(e)=>setInput(e.target.value)} onKeyPress={(e)=>e.key==='Enter'&&handleSend()} style={s.input} placeholder="Describe meeting..." />
          <button onClick={handleSend} style={s.sBtn}><Send size={18}/></button>
        </div>
      </div>
    </div>
  );
}

const s = {
  container: { display:'flex', height:'100vh', fontFamily:"'Inter', sans-serif" },
  left: { flex:1.5, padding:30, borderRight:'1px solid #ddd', overflowY:'auto' },
  right: { flex:1, display:'flex', flexDirection:'column', background:'#f9fafb' },
  header: { fontSize:20, fontWeight:'800', marginBottom:20, display:'flex', gap:10 },
  section: { display:'flex', flexDirection:'column', gap:10 },
  label: { fontSize:12, fontWeight:600, color:'#666' },
  input: { width:'100%', padding:10, borderRadius:6, border:'1px solid #ccc', outline:'none', boxSizing:'border-box' },
  inputBox: { position:'relative', display:'flex', alignItems:'center' },
  icon: { position:'absolute', right:10, color:'#999' },
  aiBox: { background:'#eff6ff', padding:10, borderRadius:6 },
  btn: { width:'100%', background:'#2563eb', color:'#fff', padding:12, border:'none', borderRadius:6, fontWeight:'bold', cursor:'pointer', display:'flex', gap:10, justifyContent:'center' },
  chatHeader: { padding:15, background:'#2563eb', color:'#fff', fontWeight:'bold' },
  chatArea: { flex:1, padding:20, overflowY:'auto', display:'flex', flexDirection:'column', gap:10 },
  msg: { padding:12, borderRadius:12, maxWidth:'85%', fontSize:13, boxShadow:'0 1px 2px rgba(0,0,0,0.1)' },
  chatIn: { padding:20, background:'#fff', borderTop:'1px solid #ddd', display:'flex', gap:10 },
  sBtn: { background:'#2563eb', border:'none', padding:10, borderRadius:6, color:'#fff', cursor:'pointer' }
};