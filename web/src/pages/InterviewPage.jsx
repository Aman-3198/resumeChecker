import React, { useState, useEffect, useRef } from 'react';
import { resumeApi, interviewApi } from '../services/api';
import toast from 'react-hot-toast';
import { Mic, MicOff, Send, CheckCircle, RotateCcw, Video, VideoOff } from 'lucide-react';
import clsx from 'clsx';

const ScoreDot = ({ score, label }) => {
  const color = score >= 7 ? 'text-green-600' : score >= 5 ? 'text-yellow-600' : 'text-red-500';
  return (
    <div className="text-center">
      <span className={clsx('text-2xl font-bold', color)}>{score}</span>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
};

export default function InterviewPage() {
  const [resumes, setResumes] = useState([]);
  const [config, setConfig] = useState({ targetRole: '', resumeId: '', mode: 'text', numQuestions: 5 });
  const [session, setSession] = useState(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [finalReport, setFinalReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);
  const [cameraStream, setCameraStream] = useState(null);
  const [videoRecording, setVideoRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState('');
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const videoChunksRef = useRef([]);

  useEffect(() => {
    if (videoRef.current && cameraStream) videoRef.current.srcObject = cameraStream;
  }, [cameraStream, session]);
  useEffect(() => () => {
    recognitionRef.current?.stop();
    cameraStream?.getTracks().forEach((track) => track.stop());
  }, [cameraStream]);
  useEffect(() => () => { if (recordedVideo) URL.revokeObjectURL(recordedVideo); }, [recordedVideo]);

  useEffect(() => {
    resumeApi.list().then(r => setResumes(r.data.data.resumes?.filter(r => r.analysisStatus === 'done') || []));
  }, []);

  // Setup Web Speech API
  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return toast.error('Voice not supported in this browser');
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      setAnswer(transcript);
    };
    rec.start();
    setRecording(true);
    recognitionRef.current = rec;
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  const speakQuestion = (text) => {
    if (config.mode !== 'voice') return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const startSession = async () => {
    if (!config.targetRole.trim()) return toast.error('Enter target role');
    setLoading(true);
    let newlyOpenedStream = null;
    try {
      if (config.mode === 'video' && !cameraStream) {
        newlyOpenedStream = await navigator.mediaDevices?.getUserMedia({ video: true, audio: true });
        if (!newlyOpenedStream) throw new Error('Camera access is not available in this browser');
        setCameraStream(newlyOpenedStream);
      }
      const res = await interviewApi.startSession(config);
      const s = res.data.data.session;
      setSession(s);
      setCurrentQIdx(0);
      setEvaluation(null);
      setFinalReport(null);
      setTimeout(() => speakQuestion(s.questions[0]), 500);
    } catch (err) {
      newlyOpenedStream?.getTracks().forEach((track) => track.stop());
      if (newlyOpenedStream) setCameraStream(null);
      toast.error(err.response?.data?.message || 'Failed to start session');
    } finally { setLoading(false); }
  };

  const startVideoAnswer = () => {
    if (!cameraStream) return toast.error('Allow camera access to start video practice');
    if (!window.MediaRecorder) return toast.error('Video recording is not supported in this browser');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return toast.error('Speech transcription is not supported in this browser');
    videoChunksRef.current = [];
    const recorder = new MediaRecorder(cameraStream);
    recorder.ondataavailable = (event) => { if (event.data.size) videoChunksRef.current.push(event.data); };
    recorder.onstop = () => {
      if (recordedVideo) URL.revokeObjectURL(recordedVideo);
      setRecordedVideo(URL.createObjectURL(new Blob(videoChunksRef.current, { type: recorder.mimeType || 'video/webm' })));
      setVideoRecording(false);
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => setAnswer(Array.from(event.results).map((result) => result[0].transcript).join(''));
    rec.onerror = () => toast.error('Speech transcription stopped. You can type your answer instead.');
    rec.start();
    recognitionRef.current = rec;
    setVideoRecording(true);
  };

  const stopVideoAnswer = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return toast.error('Write or speak your answer');
    if (videoRecording) stopVideoAnswer();
    setLoading(true);
    try {
      const res = await interviewApi.submitAnswer(session._id, { questionIndex: currentQIdx, answer });
      setEvaluation(res.data.data.evaluation);
      toast.success('Answer submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submit failed');
    } finally { setLoading(false); }
  };

  const nextQuestion = () => {
    const next = currentQIdx + 1;
    if (next < session.questions.length) {
      setCurrentQIdx(next);
      setAnswer('');
      setEvaluation(null);
      speakQuestion(session.questions[next]);
    }
  };

  const completeSession = async () => {
    setLoading(true);
    try {
      const res = await interviewApi.completeSession(session._id);
      setFinalReport(res.data.data.session);
      cameraStream?.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete');
    } finally { setLoading(false); }
  };

  const reset = () => {
    setSession(null); setFinalReport(null); setEvaluation(null); setAnswer('');
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
    if (recordedVideo) URL.revokeObjectURL(recordedVideo);
    setRecordedVideo('');
  };

  // ── Final report ─────────────────────────────────────────────────────────────
  if (finalReport) {
    const fb = finalReport.finalFeedback;
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <CheckCircle size={48} className="text-green-500 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900">Interview Complete!</h1>
          <p className="text-5xl font-bold text-brand-600 mt-2">{finalReport.overallScore}<span className="text-xl text-gray-400">/100</span></p>
        </div>
        <div className="card">
          <h3 className="font-semibold text-green-700 mb-2">Strengths</h3>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">{fb?.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
        <div className="card">
          <h3 className="font-semibold text-orange-700 mb-2">Areas to Improve</h3>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">{fb?.areasToImprove?.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
        {fb?.overallComment && <div className="card"><p className="text-sm text-gray-700">{fb.overallComment}</p></div>}
        {fb?.recommendedResources?.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-2">Recommended Resources</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-brand-600">{fb.recommendedResources.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </div>
        )}
        <button onClick={reset} className="btn-secondary w-full flex items-center justify-center gap-2">
          <RotateCcw size={16} /> Start New Interview
        </button>
      </div>
    );
  }

  // ── Active session ────────────────────────────────────────────────────────────
  if (session) {
    const question = session.questions[currentQIdx];
    const isLast = currentQIdx === session.questions.length - 1;
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">{session.targetRole} Interview</h1>
          <span className="text-sm text-gray-400">Q{currentQIdx + 1} of {session.questions.length}</span>
        </div>

        {/* Progress */}
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-brand-500 transition-all" style={{ width: `${((currentQIdx + 1) / session.questions.length) * 100}%` }} />
        </div>

        {/* Question */}
        <div className="card bg-brand-50 border-brand-200">
          <p className="text-sm font-semibold text-brand-700 mb-1">Question {currentQIdx + 1}</p>
          <p className="text-gray-900 font-medium leading-relaxed">{question}</p>
        </div>

        {config.mode === 'video' && (
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-gray-800">Video practice</p>
              <span className="text-xs text-gray-500">Recording stays in this browser</span>
            </div>
            <video ref={videoRef} autoPlay muted playsInline className="w-full max-h-72 rounded-lg bg-gray-900" />
            {recordedVideo && <video src={recordedVideo} controls playsInline className="w-full max-h-72 rounded-lg bg-gray-900" />}
            {!evaluation && (
              <button onClick={videoRecording ? stopVideoAnswer : startVideoAnswer}
                className={clsx('btn-secondary flex items-center gap-2', videoRecording && 'bg-red-50 border-red-300 text-red-700')}>
                {videoRecording ? <><VideoOff size={16} /> Stop recording</> : <><Video size={16} /> Record answer</>}
              </button>
            )}
          </div>
        )}

        {/* Answer */}
        {!evaluation && (
          <div className="card space-y-3">
            <textarea
              className="input resize-none h-32"
              placeholder="Type your answer here..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
            <div className="flex items-center gap-3">
              {config.mode === 'voice' && (
                <button onClick={recording ? stopVoice : startVoice}
                  className={clsx('btn-secondary flex items-center gap-2', recording && 'bg-red-50 border-red-300 text-red-700')}>
                  {recording ? <><MicOff size={16} /> Stop</> : <><Mic size={16} /> Record</>}
                </button>
              )}
              <button onClick={submitAnswer} disabled={loading || !answer.trim()} className="btn-primary flex items-center gap-2">
                <Send size={16} /> {loading ? 'Evaluating...' : 'Submit'}
              </button>
            </div>
          </div>
        )}

        {/* Evaluation */}
        {evaluation && (
          <div className="card space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle size={18} className="text-green-500" />
              <h3 className="font-semibold text-gray-900">Your Score: {evaluation.overallScore}/10</h3>
            </div>
            <div className="grid grid-cols-4 gap-3">
              <ScoreDot score={evaluation.scores.clarity} label="Clarity" />
              <ScoreDot score={evaluation.scores.technicalDepth} label="Technical" />
              <ScoreDot score={evaluation.scores.structure} label="Structure" />
              <ScoreDot score={evaluation.scores.confidence} label="Confidence" />
            </div>
            <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{evaluation.feedback}</p>
            <div className="flex gap-3">
              {!isLast ? (
                <button onClick={nextQuestion} className="btn-primary flex-1">Next Question →</button>
              ) : (
                <button onClick={completeSession} disabled={loading} className="btn-primary flex-1">
                  {loading ? 'Generating report...' : 'Complete & Get Report'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Setup ─────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mock Interview</h1>
        <p className="text-gray-500 mt-1">AI-powered adaptive questions with per-answer feedback.</p>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Target Role *</label>
          <input className="input" placeholder="e.g. Frontend Developer" value={config.targetRole}
            onChange={e => setConfig({ ...config, targetRole: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Resume (optional — improves questions)</label>
          <select className="input" value={config.resumeId} onChange={e => setConfig({ ...config, resumeId: e.target.value })}>
            <option value="">No resume selected</option>
            {resumes.map(r => <option key={r._id} value={r._id}>{r.originalName}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
            <select className="input" value={config.mode} onChange={e => setConfig({ ...config, mode: e.target.value })}>
              <option value="text">Text</option>
              <option value="voice">Voice (browser)</option>
              <option value="video">Video (camera + transcript)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Questions</label>
            <select className="input" value={config.numQuestions} onChange={e => setConfig({ ...config, numQuestions: Number(e.target.value) })}>
              {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        <button onClick={startSession} disabled={loading || !config.targetRole.trim()} className="btn-primary w-full py-3">
          {loading ? 'Starting...' : 'Start Interview'}
        </button>
      </div>
    </div>
  );
}
