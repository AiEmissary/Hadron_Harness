import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Animation} from './Composition.jsx';
import './style.css';
const token = document.querySelector('meta[name="hadron-preview-token"]').content;
async function api(route, data) {
  const response = await fetch('/api/' + route, {headers: {'x-hadron-preview': token, ...(data ? {'content-type': 'application/json'} : {})}, ...(data ? {method: 'POST', body: JSON.stringify(data)} : {})});
  const result = await response.json(); if (!response.ok) throw Error(result.error ?? 'Preview request failed'); return result;
}
function App() {
  const [revisions, setRevisions] = useState([]), [id, setId] = useState(''), [job, setJob] = useState(null), [error, setError] = useState('');
  const revision = revisions.find(item => item.id === id), scene = revision?.scene;
  useEffect(() => {api('revisions').then(items => {setRevisions(items); setId(items[0]?.id ?? '');}).catch(e => setError(e.message));}, []);
  useEffect(() => {
    if (!job || ['completed', 'failed', 'stopped'].includes(job.state)) return;
    const timer = setInterval(() => api('jobs/' + job.id).then(setJob).catch(e => setError(e.message)), 700);
    return () => clearInterval(timer);
  }, [job?.id, job?.state]);
  async function save() {
    setError('');
    try {
      if (job && !['completed', 'failed', 'stopped'].includes(job.state)) {await api(`jobs/${job.id}/cancel`, {}); return;}
      if (job?.state === 'completed' && job.revisionId === id) {const link = document.createElement('a'); link.href = `/api/jobs/${job.id}/video?token=${encodeURIComponent(token)}`; link.download = 'hadron-animation.mp4'; link.click(); return;}
      setJob(await api('render', {revisionId: id}));
    } catch (e) {setError(e.message);}
  }
  const active = job && !['completed', 'failed', 'stopped'].includes(job.state);
  return <main>
    <header><div><h1>Animation preview</h1><p>Hadron local prototype · editable scenes · no video service</p></div><button onClick={save} disabled={!scene}>{active ? 'Stop export' : job?.state === 'completed' && job.revisionId === id ? 'Save MP4' : 'Export MP4'}</button></header>
    <div className="revision"><label htmlFor="revision">Scene version</label><select id="revision" value={id} onChange={event => {setId(event.target.value); setError(''); if (!active) setJob(null);}}>{revisions.map((item, index) => <option key={item.id} value={item.id}>{index + 1}. {item.scene.title}</option>)}</select></div>
    {scene && <Player key={id} component={Animation} inputProps={{scene, modelBase: '/models/'}} durationInFrames={scene.fps * scene.seconds} compositionWidth={scene.width} compositionHeight={scene.height} fps={scene.fps} controls loop style={{width: '100%', borderRadius: 16, overflow: 'hidden', background: scene.background}} errorFallback={({error}) => <p role="alert">The scene could not be displayed: {error.message}</p>}/>}
    <div role="status" className="status">{job ? `${job.state === 'failed' || job.state === 'stopped' ? 'Not finished' : job.state === 'completed' ? 'MP4 ready — use Save MP4' : 'Exporting'}${job.stage ? ' · ' + job.stage : ''}${job.progress != null && active ? ' · ' + Math.round(job.progress * 100) + '%' : ''}` : 'Play the scene above. Earlier versions remain available.'}</div>
    {(error || job?.error) && <p role="alert">{error || job.error}</p>}
    {scene && <footer>{scene.dimension.toUpperCase()} · {scene.seconds} seconds · {scene.width} × {scene.height} · {scene.fps} fps<br/>This separate test preview does not change your Hadron chats or installer.</footer>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
