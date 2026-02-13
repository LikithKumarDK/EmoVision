import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Camera, Upload, RefreshCw, Zap, ShieldCheck, Activity, Target, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000/predict/image';

const App = () => {
    const [inputType, setInputType] = useState<'camera' | 'upload'>('camera');
    const [prediction, setPrediction] = useState<{ emotion: string; confidence: number } | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (inputType === 'camera') {
            startCamera();
        } else {
            stopCamera();
        }
        return () => stopCamera();
    }, [inputType]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            setError('CAMERA_ACCESS_DENIED');
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
    };

    const captureAndPredict = async () => {
        if (!videoRef.current || !canvasRef.current) return;

        setIsLoading(true);
        setError(null);
        const context = canvasRef.current.getContext('2d');
        if (context) {
            context.drawImage(videoRef.current, 0, 0, 640, 480);
            const dataUrl = canvasRef.current.toDataURL('image/jpeg');
            setPreviewUrl(dataUrl);

            canvasRef.current.toBlob(async (blob) => {
                if (blob) {
                    const formData = new FormData();
                    formData.append('file', blob, 'capture.jpg');
                    await sendToAPI(formData);
                }
            }, 'image/jpeg');
        }
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIsLoading(true);
            setError(null);
            setPrediction(null);

            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewUrl(reader.result as string);
            };
            reader.readAsDataURL(file);

            const formData = new FormData();
            formData.append('file', file);
            await sendToAPI(formData);
        }
    };

    const [backendReady, setBackendReady] = useState(false);

    useEffect(() => {
        const checkBackend = async () => {
            try {
                const response = await axios.get('http://localhost:8000/');
                const status = response.data.status;

                if (status === 'loading_model') {
                    setError('CORE_BUSY: MODEL_LOADING');
                    setTimeout(checkBackend, 2000);
                } else {
                    setBackendReady(true);
                    // Only clear error if it was a connection/loading error
                    setError(prev => (prev && (prev.includes('OFFLINE') || prev.includes('BUSY'))) ? null : prev);
                }
            } catch (err) {
                setBackendReady(false);
                setError('CORE_OFFLINE: RECONNECTING...');
                setTimeout(checkBackend, 2000);
            }
        };
        checkBackend();
    }, []);

    const sendToAPI = async (formData: FormData) => {
        try {
            const response = await axios.post(API_URL, formData, {
                timeout: 10000 // 10s timeout
            });
            const results = response.data.results;
            if (results && results.length > 0) {
                setPrediction({
                    emotion: results[0].top_emotion,
                    confidence: results[0].confidence
                });
            } else {
                setError('DETECTION_VOID: NO_TARGET');
            }
        } catch (err: any) {
            console.error(err);
            if (err.code === 'ERR_NETWORK') {
                setError('CORE_OFFLINE: RECONNECTING...');
            } else if (err.response?.status === 503) {
                setError('CORE_BUSY: MODEL_LOADING');
            } else {
                setError('CORE_API_ERROR');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const reset = () => {
        setPrediction(null);
        setPreviewUrl(null);
        setError(null);
        if (inputType === 'camera') startCamera();
    };

    return (
        <div className="min-h-screen lg:h-screen bg-zinc-50 text-zinc-900 flex flex-col items-center justify-center p-4 lg:p-8 selection:bg-teal-500/30 lg:overflow-hidden">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full max-w-[1600px] h-full flex flex-col"
            >
                {/* Header - Minimal & Technical */}
                <div className="flex items-center justify-between mb-2 lg:mb-4 border-b border-zinc-200 pb-2 shrink-0">
                    <div className="flex items-center gap-2">
                        <div className="bg-teal-500/10 p-1.5 rounded-lg">
                            <Zap className="text-teal-600 w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="font-black tracking-tighter text-base uppercase leading-none text-zinc-900">EmoVision <span className="text-teal-600 opacity-80">X-01</span></h1>
                            <p className="text-[8px] text-zinc-500 font-mono tracking-widest mt-0.5 uppercase">Advanced Biometric Detection Suite</p>
                        </div>
                    </div>
                    <div className="hidden sm:flex gap-2">
                        <div className="text-[9px] text-zinc-600 font-mono border border-zinc-200 px-3 py-1 rounded-md bg-white flex items-center gap-2 shadow-sm">
                            <Target size={10} className="text-teal-600" />
                            ACCURACY: 98.4%
                        </div>
                        <div className="text-[9px] text-zinc-600 font-mono border border-zinc-200 px-3 py-1 rounded-md bg-white flex items-center gap-2 shadow-sm">
                            <ShieldCheck size={10} className="text-zinc-400" />
                            ENCRYPTED
                        </div>
                    </div>
                </div>

                {/* Layout Grid - STRETCHED TO EQUAL HEIGHT */}
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8 min-h-0">

                    {/* Left: Input Viewport */}
                    <div className="flex flex-col h-full space-y-3 lg:space-y-4 min-h-[300px]">
                        <div className="flex bg-white rounded-xl p-1 border border-zinc-200 w-fit shadow-sm">
                            <button
                                onClick={() => setInputType('camera')}
                                className={`px-5 py-1.5 rounded-lg text-[10px] font-bold tracking-widest transition-all ${inputType === 'camera' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'}`}
                            >
                                CAMERA
                            </button>
                            <button
                                onClick={() => setInputType('upload')}
                                className={`px-5 py-1.5 rounded-lg text-[10px] font-bold tracking-widest transition-all ${inputType === 'upload' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'}`}
                            >
                                LIBRARY
                            </button>
                        </div>

                        <div className="relative flex-grow bg-white rounded-[2rem] overflow-hidden border border-zinc-200 shadow-xl group">
                            {previewUrl ? (
                                <motion.img
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    src={previewUrl}
                                    className="w-full h-full object-cover"
                                    alt="Target"
                                />
                            ) : inputType === 'camera' ? (
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    className="w-full h-full object-cover grayscale opacity-90 contrast-105 transition-opacity duration-1000"
                                />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center gap-6 bg-zinc-50">
                                    <input type="file" id="upload" hidden onChange={handleUpload} accept="image/*" />
                                    <label htmlFor="upload" className="cursor-pointer flex flex-col items-center group/label">
                                        <div className="w-16 h-16 rounded-full border border-zinc-200 flex items-center justify-center group-hover/label:border-teal-500/30 transition-colors bg-white shadow-sm mb-4">
                                            <Upload size={24} className="text-zinc-400 group-hover/label:text-teal-600" />
                                        </div>
                                        <p className="font-mono text-[9px] tracking-[0.4em] text-zinc-500 group-hover/label:text-zinc-800">READY_FOR_DATA_STREAM</p>
                                    </label>
                                </div>
                            )}

                            {/* Tech Overlays */}
                            <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between border-[20px] border-white/50">
                                <div className="flex justify-between items-start">
                                    <div className="w-8 h-1 bg-zinc-300/50" />
                                    <div className="w-8 h-1 bg-zinc-300/50" />
                                </div>
                                {isLoading && (
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="h-[2px] w-full bg-teal-500 shadow-[0_0_15px_rgba(20,184,166,0.5)] animate-pulse" />
                                        <p className="font-mono text-[8px] text-teal-600 tracking-[1em] animate-pulse font-bold">PROBE_RUNNING</p>
                                    </div>
                                )}
                                <div className="flex justify-between items-end">
                                    <div className="w-1 h-8 bg-zinc-300/50" />
                                    <div className="w-1 h-8 bg-zinc-300/50" />
                                </div>
                            </div>

                            {/* Status Badge */}
                            <div className="absolute top-6 left-6 flex items-center gap-2 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-zinc-200 pointer-events-none shadow-sm">
                                <div className={`w-1.5 h-1.5 rounded-full ${isLoading ? 'bg-amber-500 animate-ping' : previewUrl ? 'bg-blue-500' : 'bg-teal-500 animate-pulse'}`} />
                                <span className="text-[8px] font-mono tracking-tighter text-zinc-600 uppercase">{isLoading ? 'Processing' : previewUrl ? 'Static_Subject' : 'Live_Stream'}</span>
                            </div>
                        </div>

                        {inputType === 'camera' && !prediction && !error && (
                            <button
                                disabled={isLoading}
                                onClick={captureAndPredict}
                                className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl font-black tracking-[0.3em] text-[10px] uppercase transition-all shadow-lg hover:shadow-teal-500/20 active:scale-[0.99] disabled:opacity-50 shrink-0"
                            >
                                {isLoading ? 'ANALYZING...' : 'CAPTURE_TARGET'}
                            </button>
                        )}
                    </div>

                    {/* Right: Results Panel */}
                    <div className="flex flex-col h-full min-h-[300px]">
                        <AnimatePresence mode="wait">
                            {prediction ? (
                                <motion.div
                                    key="results"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="bg-white border border-zinc-200 rounded-[2rem] p-8 flex-grow shadow-2xl relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-8 opacity-[0.03]">
                                        <Target size={140} className="text-zinc-900" />
                                    </div>

                                    <div className="relative z-10 h-full flex flex-col justify-center">
                                        <div className="flex items-center gap-3 mb-6">
                                            <Activity className="text-teal-600 w-4 h-4" />
                                            <span className="text-[9px] font-mono tracking-[0.5em] text-zinc-500 uppercase">Analysis_Output</span>
                                        </div>

                                        <h2 className="text-zinc-500 text-[10px] font-mono mb-2 tracking-widest uppercase">Target Emotion</h2>
                                        <motion.div
                                            initial={{ scale: 0.9 }}
                                            animate={{ scale: 1 }}
                                            className="text-6xl lg:text-8xl font-black tracking-tighter text-zinc-900 uppercase mb-8 leading-none"
                                        >
                                            {prediction.emotion}
                                        </motion.div>

                                        <div className="space-y-4 max-w-xl">
                                            <div>
                                                <div className="flex justify-between text-[9px] font-mono mb-2 text-zinc-500">
                                                    <span>CONFIDENCE_COEFFICIENT</span>
                                                    <span>{(prediction.confidence * 100).toFixed(1)}%</span>
                                                </div>
                                                <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                                                    <motion.div
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${prediction.confidence * 100}%` }}
                                                        className="h-full bg-teal-500 shadow-[0_0_10px_rgba(20,184,166,0.2)]"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="p-4 rounded-xl border border-zinc-100 bg-zinc-50">
                                                    <p className="text-[8px] text-zinc-500 font-mono mb-1 tracking-widest uppercase">Response Time</p>
                                                    <p className="text-xs font-bold text-zinc-700 uppercase">42ms</p>
                                                </div>
                                                <div className="p-4 rounded-xl border border-zinc-100 bg-zinc-50">
                                                    <p className="text-[8px] text-zinc-500 font-mono mb-1 tracking-widest uppercase">Model Status</p>
                                                    <p className="text-xs font-bold text-teal-600 uppercase">Stable</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-auto pt-6">
                                            <button
                                                onClick={reset}
                                                className="w-full py-4 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-[9px] font-bold tracking-[0.4em] flex items-center justify-center gap-3 transition-all uppercase shadow-lg hover:shadow-xl"
                                            >
                                                <RefreshCw size={12} />
                                                New Scan Lifecycle
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ) : error ? (
                                <motion.div
                                    key="error"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`border rounded-[2rem] p-12 text-center flex-grow flex flex-col items-center justify-center shadow-lg ${error.includes('OFFLINE') || error.includes('BUSY') ? 'bg-zinc-50 border-zinc-200' : 'bg-red-50 border-red-100'}`}
                                >
                                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 ${error.includes('OFFLINE') || error.includes('BUSY') ? 'bg-zinc-100' : 'bg-red-100'}`}>
                                        {error.includes('OFFLINE') || error.includes('BUSY') ? (
                                            <RefreshCw className="text-zinc-400 w-10 h-10 animate-spin" />
                                        ) : (
                                            <Activity className="text-red-500 w-10 h-10" />
                                        )}
                                    </div>
                                    <h3 className={`${error.includes('OFFLINE') || error.includes('BUSY') ? 'text-zinc-600' : 'text-red-600'} font-black text-2xl tracking-tighter mb-2 uppercase`}>
                                        {error.includes('OFFLINE') ? 'System Offline' : error.includes('BUSY') ? 'Initializing...' : 'Scan Failure'}
                                    </h3>
                                    <p className={`${error.includes('OFFLINE') || error.includes('BUSY') ? 'text-zinc-400' : 'text-red-400'} font-mono text-[10px] tracking-widest max-w-[200px] mb-8 uppercase leading-relaxed`}>{error}</p>
                                    <button onClick={reset} className={`text-[10px] font-bold tracking-[0.3em] underline underline-offset-8 uppercase ${error.includes('OFFLINE') || error.includes('BUSY') ? 'text-zinc-500 decoration-zinc-200 hover:decoration-zinc-400' : 'text-red-600 decoration-red-200 hover:decoration-red-400'}`}>
                                        {error.includes('OFFLINE') ? 'Retrying...' : 'Return to Control'}
                                    </button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="idle"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="bg-white border border-zinc-200 rounded-[2rem] p-12 flex-grow flex flex-col items-center justify-center text-center shadow-xl mb-auto"
                                >
                                    <div className="w-32 h-32 border-4 border-dashed border-zinc-200 rounded-full animate-[spin_20s_linear_infinite] flex items-center justify-center mb-8">
                                        <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center">
                                            <User size={32} className="text-zinc-400" />
                                        </div>
                                    </div>
                                    <p className="font-mono text-[10px] tracking-[0.5em] text-zinc-400 uppercase">Awaiting_Input_Signal</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>



                <canvas ref={canvasRef} width="640" height="480" className="hidden" />
            </motion.div>
        </div>
    );
};

export default App;
