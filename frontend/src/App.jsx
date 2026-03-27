import { useState, useRef, useEffect } from 'react';
import './App.css';

function App() {
  const [stream, setStream] = useState(null);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recording, setRecording] = useState(false);
  const [capturedFile, setCapturedFile] = useState(null);
  const [mediaList, setMediaList] = useState([]);
  const [uploading, setUploading] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    fetchMediaList();
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Please allow camera and microphone access");
    }
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (canvas && video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        setCapturedFile(file);
        alert("Photo captured! You can now upload it.");
      }, 'image/jpeg');
    }
  };

  const startRecording = () => {
    if (stream) {
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const file = new File([blob], `video_${Date.now()}.webm`, { type: 'video/webm' });
        setCapturedFile(file);
        alert("Video recorded! You can now upload it.");
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setRecording(false);
    }
  };

  const uploadMedia = async () => {
    if (!capturedFile) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', capturedFile);

    try {
      const response = await fetch('http://localhost:8080/api/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        alert("Uploaded successfully!");
        setCapturedFile(null);
        fetchMediaList();
      } else {
        alert("Upload failed.");
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const fetchMediaList = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/media/list');
      const data = await response.json();
      setMediaList(data);
    } catch (err) {
      console.error("Error fetching media list:", err);
    }
  };

  return (
    <div className="container">
      <div className="header-section">
        <h1>VisionVault</h1>
        <p>Capture and archive your moments directly to your secure cloud storage.</p>
      </div>
      
      <div className="camera-box">
        <video ref={videoRef} autoPlay playsInline muted />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <div className="controls">
        <button className="capture-btn" onClick={capturePhoto} disabled={recording}>
          <span>📸</span> Capture Photo
        </button>
        {!recording ? (
          <button onClick={startRecording}>
            <span>🎥</span> Start Recording
          </button>
        ) : (
          <button onClick={stopRecording} className="stop-btn">
            <span>⏹️</span> Stop Recording
          </button>
        )}
      </div>

      {capturedFile && (
        <div className="preview-action">
          <div className="preview-header">
            <h3>Ready for Storage</h3>
            <p>File: {capturedFile.name}</p>
          </div>
          <div className="actions">
            <button onClick={uploadMedia} disabled={uploading} className="upload-btn">
              {uploading ? '🚀 Uploading...' : '💾 Save to Database'}
            </button>
            <button onClick={() => setCapturedFile(null)} className="cancel-btn">
              Discard
            </button>
          </div>
        </div>
      )}

      <div className="gallery">
        <h2>History Repository</h2>
        <div className="media-grid">
          {mediaList.map((media) => (
            <div key={media.id} className="media-item">
              <div className="media-content">
                {media.type.startsWith('image') ? (
                  <img src={`http://localhost:8080/api/media/${media.id}`} alt={media.name} />
                ) : (
                  <video src={`http://localhost:8080/api/media/${media.id}`} controls />
                )}
              </div>
              <div className="media-info">
                <span>{media.type.split('/')[1]}</span>
                <p>{media.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
