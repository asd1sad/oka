
import React, { useEffect, useState } from 'react';

export default function App() {
  const [progress, setProgress] = useState({});       // % descargado por url
  const [blobUrls, setBlobUrls] = useState({});       // url -> blobObjectURL
  const [currentSong, setCurrentSong] = useState(''); // src usado por <audio>
  const [status, setStatus] = useState({});           // mensajes opcionales por url

  const songs = [
    { title: 'Garage Punk Song', url: '/songs/garage.mp3' },
    { title: 'Surf Rock Song', url: '/songs/surf.mp3' },
    { title: 'Surf Rock Song 2', url: '/songs/surf2.mp3' },
  ];

  useEffect(() => {
    // iniciar descargas en segundo plano al montar
    songs.forEach((s) => downloadAndBuildBlob(s));
    // limpiar object URLs al desmontar
    return () => {
      Object.values(blobUrls).forEach(url => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intencional: solo al montar

  const downloadAndBuildBlob = async (song) => {
    setProgress((p) => ({ ...p, [song.url]: 0 }));
    setStatus((s) => ({ ...s, [song.url]: 'Iniciando descarga...' }));

    try {
      const response = await fetch(song.url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      // Si no hay body stream (por ejemplo en algunos caches), usamos blob()
      if (!response.body) {
        setStatus((s) => ({ ...s, [song.url]: 'Descargando (sin stream)...' }));
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        setBlobUrls((b) => ({ ...b, [song.url]: objectUrl }));
        setProgress((p) => ({ ...p, [song.url]: 100 }));
        setStatus((s) => ({ ...s, [song.url]: 'Descargada' }));
        return;
      }

      const reader = response.body.getReader();
      const contentLengthHeader = response.headers.get('Content-Length');
      const contentType = response.headers.get('Content-Type') || 'audio/mpeg';
      const total = contentLengthHeader ? +contentLengthHeader : 0;

      let receivedLength = 0;
      const chunks = []; // array de Uint8Array chunks

      setStatus((s) => ({ ...s, [song.url]: 'Descargando (stream)...' }));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        receivedLength += value.length;

        if (total) {
          const pct = Math.floor((receivedLength / total) * 100);
          setProgress((p) => ({ ...p, [song.url]: pct }));
        } else {
          // si no viene content-length, indicamos progreso indefinido (animar al 50%/75% etc.)
          setProgress((p) => ({ ...p, [song.url]: Math.min((p[song.url] || 0) + 10, 95) }));
        }
      }

      // unir chunks en un solo Blob
      const blob = new Blob(chunks, { type: contentType });
      const objectUrl = URL.createObjectURL(blob);
      setBlobUrls((b) => ({ ...b, [song.url]: objectUrl }));
      setProgress((p) => ({ ...p, [song.url]: 100 }));
      setStatus((s) => ({ ...s, [song.url]: 'Descargada' }));
    } catch (err) {
      console.error('Error descargando', song.url, err);
      setStatus((s) => ({ ...s, [song.url]: `Error: ${err.message}` }));
      setProgress((p) => ({ ...p, [song.url]: 0 }));
    }
  };

  const handlePlay = (song) => {
    // preferir blobUrl si existe, sino la URL remota (si está online)
    const src = blobUrls[song.url] || song.url;
    setCurrentSong(src);
  };

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>Mi PWA Music</h1>

      {songs.map((song) => (
        <div key={song.url} style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <strong>{song.title}</strong>
            <div style={{ fontSize: 12, color: '#555' }}>{status[song.url] || ''}</div>
            {progress[song.url] === 100 ? (
              <button onClick={() => handlePlay(song)}>▶ Reproducir</button>
            ) : (
              <div style={{ fontSize: 12, color: '#888' }}>Descargando...</div>
            )}
          </div>

          {/* Barra de progreso */}
          <div
            style={{
              width: '100%',
              background: '#eee',
              height: 14,
              marginTop: 8,
              borderRadius: 6,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progress[song.url] || 0}%`,
                background: 'green',
                height: '100%',
                transition: 'width 0.2s linear',
              }}
            />
          </div>

          {/* Mensaje pequeño */}
          <div style={{ fontSize: 11, color: '#666', marginTop: 6 }}>
            {progress[song.url] ? `${progress[song.url]}%` : '0%'}
            {blobUrls[song.url] && ' — listo offline'}
          </div>
        </div>
      ))}

      <div style={{ marginTop: 30 }}>
        <h2>Reproductor</h2>
        {currentSong ? (
          <audio key={currentSong} src={currentSong} controls autoPlay />
        ) : (
          <div style={{ color: '#666' }}>Elegí una canción para reproducir</div>
        )}
      </div>
    </div>
  );
}