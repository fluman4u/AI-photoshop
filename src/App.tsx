import React, { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Upload, Image as ImageIcon, Wand2, Sparkles, Download, RefreshCw, Camera } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const STYLES = [
  { id: 'corporate', label: 'Corporate Grey Backdrop', prompt: 'Edit this image to be a professional corporate headshot with a clean grey studio backdrop. Ensure the person looks professional, well-lit, and the face remains recognizable.' },
  { id: 'tech', label: 'Modern Tech Office', prompt: 'Edit this image to be a professional headshot set in a modern tech office with blurred background. Ensure the person looks professional, well-lit, and the face remains recognizable.' },
  { id: 'outdoor', label: 'Outdoor Natural Light', prompt: 'Edit this image to be a professional headshot with beautiful outdoor natural lighting and a softly blurred natural background. Ensure the person looks professional, well-lit, and the face remains recognizable.' },
  { id: 'studio', label: 'Studio Lighting', prompt: 'Edit this image to be a professional headshot with dramatic studio lighting and a dark background. Ensure the person looks professional, well-lit, and the face remains recognizable.' },
  { id: 'minimalist', label: 'Minimalist White', prompt: 'Edit this image to be a professional headshot with a pure white minimalist background. Ensure the person looks professional, well-lit, and the face remains recognizable.' },
];

export default function App() {
  const [originalImage, setOriginalImage] = useState<{ data: string; mimeType: string; url: string } | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<string>(STYLES[0].id);
  const [customPrompt, setCustomPrompt] = useState('');
  const [activeTab, setActiveTab] = useState<'headshot' | 'custom'>('headshot');
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const base64Data = result.split(',')[1];
      setOriginalImage({
        data: base64Data,
        mimeType: file.type,
        url: result,
      });
      setGeneratedImage(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const generateImage = async (promptToUse: string) => {
    if (!originalImage) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: originalImage.data,
                mimeType: originalImage.mimeType,
              },
            },
            {
              text: promptToUse,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          setGeneratedImage(`data:image/png;base64,${base64EncodeString}`);
          foundImage = true;
          break;
        }
      }
      
      if (!foundImage) {
        setError("Could not generate an image. Please try a different prompt or image.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateHeadshot = () => {
    const style = STYLES.find(s => s.id === selectedStyle);
    if (style) {
      generateImage(style.prompt);
    }
  };

  const handleCustomEdit = () => {
    if (customPrompt.trim()) {
      generateImage(customPrompt);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans p-4 md:p-8 lg:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex items-center gap-3">
          <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center shadow-lg">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">AI Headshot Studio</h1>
            <p className="text-neutral-500 mt-1 text-sm md:text-base">Professional portraits & AI edits in seconds.</p>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Column: Input & Controls */}
          <div className="lg:col-span-5 space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200">
              <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-neutral-400" />
                Source Image
              </h2>
              
              {originalImage ? (
                <div className="relative group rounded-2xl overflow-hidden bg-neutral-100 aspect-[4/5] md:aspect-square">
                  <img src={originalImage.url} alt="Original" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white text-black px-5 py-2.5 rounded-full font-medium text-sm hover:bg-neutral-100 transition-colors shadow-lg flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Replace Image
                    </button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-[4/5] md:aspect-square border-2 border-dashed border-neutral-300 rounded-2xl flex flex-col items-center justify-center text-neutral-500 hover:bg-neutral-50 hover:border-neutral-400 transition-colors group"
                >
                  <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-neutral-200 transition-colors">
                    <Upload className="w-8 h-8 text-neutral-400 group-hover:text-neutral-600 transition-colors" />
                  </div>
                  <span className="font-medium text-neutral-700">Upload a selfie</span>
                  <span className="text-sm mt-1">JPG, PNG up to 10MB</span>
                </button>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            {/* Controls Section */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200">
              <div className="flex border-b border-neutral-200 mb-6">
                <button 
                  onClick={() => setActiveTab('headshot')}
                  className={`pb-3 px-4 text-sm font-medium transition-colors relative flex-1 ${activeTab === 'headshot' ? 'text-black' : 'text-neutral-500 hover:text-neutral-700'}`}
                >
                  Headshot Styles
                  {activeTab === 'headshot' && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-black rounded-t-full" />
                  )}
                </button>
                <button 
                  onClick={() => setActiveTab('custom')}
                  className={`pb-3 px-4 text-sm font-medium transition-colors relative flex-1 ${activeTab === 'custom' ? 'text-black' : 'text-neutral-500 hover:text-neutral-700'}`}
                >
                  Custom Edit
                  {activeTab === 'custom' && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-black rounded-t-full" />
                  )}
                </button>
              </div>

              {activeTab === 'headshot' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    {STYLES.map(style => (
                      <button
                        key={style.id}
                        onClick={() => setSelectedStyle(style.id)}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          selectedStyle === style.id 
                            ? 'border-black bg-neutral-50 ring-1 ring-black shadow-sm' 
                            : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="font-medium">{style.label}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleGenerateHeadshot}
                    disabled={!originalImage || isGenerating}
                    className="w-full py-4 bg-black text-white rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-4 shadow-md"
                  >
                    {isGenerating ? (
                      <><RefreshCw className="w-5 h-5 animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles className="w-5 h-5" /> Generate Headshot</>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      What would you like to change?
                    </label>
                    <textarea
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="e.g., Add a retro filter, remove the person in the background, make it look like a painting..."
                      className="w-full p-4 rounded-2xl border border-neutral-200 focus:border-black focus:ring-1 focus:ring-black outline-none resize-none h-32 transition-all bg-neutral-50"
                    />
                  </div>
                  <button
                    onClick={handleCustomEdit}
                    disabled={!originalImage || !customPrompt.trim() || isGenerating}
                    className="w-full py-4 bg-black text-white rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
                  >
                    {isGenerating ? (
                      <><RefreshCw className="w-5 h-5 animate-spin" /> Applying Edit...</>
                    ) : (
                      <><Wand2 className="w-5 h-5" /> Apply Edit</>
                    )}
                  </button>
                </div>
              )}

              {error && (
                <div className="mt-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm border border-red-100 flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Result */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-200 h-full min-h-[600px] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-neutral-400" />
                  Result
                </h2>
                {generatedImage && (
                  <a 
                    href={generatedImage} 
                    download="headshot.png"
                    className="flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-black transition-colors bg-neutral-100 hover:bg-neutral-200 px-4 py-2 rounded-xl"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </a>
                )}
              </div>
              
              <div className="flex-1 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-center overflow-hidden relative">
                {isGenerating ? (
                  <div className="flex flex-col items-center text-neutral-400">
                    <RefreshCw className="w-10 h-10 animate-spin mb-4 text-black" />
                    <p className="font-medium animate-pulse text-neutral-600">AI is working its magic...</p>
                  </div>
                ) : generatedImage ? (
                  <img 
                    src={generatedImage} 
                    alt="Generated result" 
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center text-neutral-400 max-w-sm px-6">
                    <div className="w-20 h-20 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Wand2 className="w-10 h-10 text-neutral-300" />
                    </div>
                    <p className="text-lg font-medium mb-2 text-neutral-600">No image generated yet</p>
                    <p className="text-sm text-neutral-500">Upload a selfie and select a style or enter a custom prompt to see the result here.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

