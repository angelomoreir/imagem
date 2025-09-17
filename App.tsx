import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { Mode, AspectRatio, FileData, GeneratedMedia, Creation, Operation, PromptHistoryItem, EditorState } from './types';
import { Mode as ModeEnum } from './types';
import { useI18n } from './hooks/useI18n';
import { ImageUploader } from './components/ImageUploader';
import { PromptEditorModal } from './components/modals/PromptEditorModal';
import { GalleryModal } from './components/modals/GalleryModal';
import { PromptBuilderModal } from './components/modals/PromptBuilderModal';
import { PromptHelperModal } from './components/modals/PromptHelperModal';
import { ImageEditorModal } from './components/modals/ImageEditorModal';
import { SpinnerIcon, ExpandIcon, LightbulbIcon, TranslateIcon, DownloadIcon, RebaseIcon, WandIcon, PencilIcon, SlidersIcon, ChevronDownIcon, DiceIcon, HistoryIcon, CloseIcon, PlayIcon } from './components/icons';
import * as gemini from './services/gemini';
import * as db from './services/db';

const PROMPT_HISTORY_LIMIT = 50;

const fileDataToUrl = (fileData: FileData): string => `data:${fileData.mimeType};base64,${fileData.base64}`;

// Helper components defined outside App to prevent re-renders
const ModeToggle: React.FC<{ mode: Mode; setMode: (mode: Mode) => void; disabled: boolean; }> = ({ mode, setMode, disabled }) => {
    const { t } = useI18n();
    return (
        <div className="relative flex w-full p-1 bg-slate-800 rounded-full">
            <span className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-brand-yellow rounded-full transition-transform duration-300 ease-in-out ${mode === ModeEnum.Video ? 'translate-x-full' : ''}`}></span>
            <button onClick={() => setMode(ModeEnum.Image)} disabled={disabled} className="relative z-10 w-1/2 py-2 text-sm font-bold rounded-full transition-colors">
                <span className={mode === ModeEnum.Image ? 'text-slate-900' : 'text-slate-200'}>{t('controls.mode.image')}</span>
            </button>
            <button onClick={() => setMode(ModeEnum.Video)} disabled={disabled} className="relative z-10 w-1/2 py-2 text-sm font-bold rounded-full transition-colors">
                <span className={mode === ModeEnum.Video ? 'text-slate-900' : 'text-slate-200'}>{t('controls.mode.video')}</span>
            </button>
        </div>
    );
};

const AspectRatioSelector: React.FC<{ selected: AspectRatio, onSelect: (ar: AspectRatio) => void }> = ({ selected, onSelect }) => {
    const { t } = useI18n();
    const ratios: AspectRatio[] = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    const aspectStyles: Record<AspectRatio, string> = { '1:1': 'w-10 h-10', '16:9': 'w-16 h-9', '9:16': 'w-9 h-16', '4:3': 'w-12 h-9', '3:4': 'w-9 h-12' };

    return (
        <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">{t('controls.aspectRatioLabel')}</label>
            <div className="flex items-end space-x-3">
                {ratios.map(r => (
                    <button key={r} onClick={() => onSelect(r)} className={`flex flex-col items-center group`}>
                        <div className={`bg-slate-700 rounded-md flex items-center justify-center transition-colors ${selected === r ? 'bg-brand-yellow' : 'group-hover:bg-slate-600'}`}>
                            <div className={`${aspectStyles[r]} m-1 bg-slate-800 rounded-sm`}></div>
                        </div>
                        <span className={`mt-1 text-xs ${selected === r ? 'text-brand-yellow' : 'text-slate-400'}`}>{r}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};

const MediaDisplay: React.FC<{ media: GeneratedMedia | null, isLoading: boolean, loadingMessage: string, onUseAsBase: (data: FileData) => void, onEdit: (media: GeneratedMedia) => void }> = ({ media, isLoading, loadingMessage, onUseAsBase, onEdit }) => {
    const { t } = useI18n();
    const handleUseAsBase = () => {
        if (media?.type === 'image' && media.base64) {
            onUseAsBase({
                base64: media.base64,
                mimeType: 'image/jpeg',
                name: 'generated-image.jpg'
            });
        }
    };
    
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <SpinnerIcon className="w-16 h-16 text-brand-yellow" />
                <p className="mt-4 text-xl font-semibold text-slate-300">{loadingMessage}</p>
            </div>
        );
    }
    
    if (!media) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="text-5xl mb-4">🍌</div>
                <h2 className="text-3xl font-bold text-slate-200">{t('mediaDisplay.welcomeTitle')}</h2>
                <p className="text-slate-400 mt-2">{t('mediaDisplay.welcomeMessage')}</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4">
            <div className="relative group w-full max-w-2xl aspect-auto">
                {media.type === 'image' ? (
                    <img src={media.url} alt="Generated media" className="rounded-lg shadow-2xl w-full h-auto object-contain max-h-[80vh]" />
                ) : (
                    <video src={media.url} controls autoPlay loop className="rounded-lg shadow-2xl w-full h-auto object-contain max-h-[80vh]" />
                )}
                {media.type === 'image' && (
                    <div className="absolute top-4 right-4 flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <a href={media.url} download="nano-banana-creation.jpg" className="p-3 bg-slate-900/80 hover:bg-brand-yellow hover:text-slate-900 rounded-full text-white cursor-pointer" title={t('mediaDisplay.downloadTitle')}>
                            <DownloadIcon className="w-6 h-6" />
                        </a>
                        <button onClick={handleUseAsBase} className="p-3 bg-slate-900/80 hover:bg-brand-yellow hover:text-slate-900 rounded-full text-white" title={t('mediaDisplay.useAsBaseTitle')}>
                            <RebaseIcon className="w-6 h-6" />
                        </button>
                        <button onClick={() => onEdit(media)} className="p-3 bg-slate-900/80 hover:bg-brand-yellow hover:text-slate-900 rounded-full text-white" title={t('mediaDisplay.editTitle')}>
                            <PencilIcon className="w-6 h-6" />
                        </button>
                    </div>
                )}
            </div>
            {media.text && (
                <div className="mt-4 p-4 bg-slate-900 rounded-lg text-sm text-slate-300 w-full max-w-2xl">
                    <p className="whitespace-pre-wrap">{media.text}</p>
                </div>
            )}
        </div>
    );
};

const LanguageSwitcher: React.FC = () => {
    const { language, setLanguage, t } = useI18n();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button onClick={() => setIsOpen(!isOpen)} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-md font-semibold transition-colors flex items-center gap-2">
                <span>{language.toUpperCase()}</span>
                <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="absolute right-0 mt-2 w-36 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-10">
                    <button onClick={() => { setLanguage('en'); setIsOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700">
                        {t('languages.en')}
                    </button>
                    <button onClick={() => { setLanguage('pt-pt'); setIsOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700">
                        {t('languages.pt-pt')}
                    </button>
                </div>
            )}
        </div>
    );
};


export default function App() {
    // i18n
    const { t } = useI18n();

    // State
    const [mode, setMode] = useState<Mode>(ModeEnum.Image);
    const [prompt, setPrompt] = useState('');
    const [negativePrompt, setNegativePrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [baseImage, setBaseImage] = useState<FileData | null>(null);
    const [blendImage, setBlendImage] = useState<FileData | null>(null);
    const [seed, setSeed] = useState<string>('');
    
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [generatedMedia, setGeneratedMedia] = useState<GeneratedMedia | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Modals & UI State
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [isHelperOpen, setIsHelperOpen] = useState(false);
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const [isBuilderOpen, setIsBuilderOpen] = useState(false);
    const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
    const [imageToEdit, setImageToEdit] = useState<GeneratedMedia | null>(null);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [showPromptHistory, setShowPromptHistory] = useState(false);
    const historyRef = useRef<HTMLDivElement>(null);
    
    // Gallery & History State
    const [creations, setCreations] = useState<Creation[]>([]);
    const [promptHistory, setPromptHistory] = useState<PromptHistoryItem[]>([]);
    
    // Image Editor Session State
    const [savedEditorState, setSavedEditorState] = useState<EditorState | null>(null);
    const [savedEditorStateForId, setSavedEditorStateForId] = useState<string | null>(null);


    const fetchCreations = useCallback(async () => {
        const items = await db.getCreations();
        setCreations(items);
    }, []);

    // Load prompt history from local storage on mount
    useEffect(() => {
        const storedHistory = localStorage.getItem('promptHistory');
        if (storedHistory) {
            try {
                const parsed = JSON.parse(storedHistory);
                // Simple migration: if the old format (array of strings) is detected, clear it.
                if (parsed.length > 0 && typeof parsed[0] === 'string') {
                    localStorage.removeItem('promptHistory');
                    setPromptHistory([]);
                } else {
                    setPromptHistory(parsed);
                }
            } catch (e) {
                console.error("Failed to parse prompt history, clearing it.", e);
                localStorage.removeItem('promptHistory');
            }
        }
        fetchCreations();
    }, [fetchCreations]);
    
    // Click outside handler for prompt history popover
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
                setShowPromptHistory(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [historyRef]);

    // UI Logic
    const isEditing = mode === ModeEnum.Image && !!baseImage;
    const buttonText = mode === ModeEnum.Video ? t('controls.generateButtonVideo') : (isEditing ? t('controls.generateButtonEditing') : t('controls.generateButton'));

    const clearAll = useCallback(() => {
        setPrompt('');
        setNegativePrompt('');
        setAspectRatio('1:1');
        setBaseImage(null);
        setBlendImage(null);
        setSeed('');
        setShowAdvanced(false);
        setGeneratedMedia(null);
        setError(null);
        setIsLoading(false);
    }, []);
    
    const handleUseAsBase = useCallback((fileData: FileData) => {
        setMode(ModeEnum.Image);
        setBaseImage(fileData);
        setBlendImage(null);
        setGeneratedMedia(null);
    }, []);
    
    // Prompt History Management
    const updatePromptHistory = useCallback((newPrompt: string, media: GeneratedMedia) => {
        if (!newPrompt.trim()) return;

        const newItem: PromptHistoryItem = {
            id: Date.now(),
            prompt: newPrompt,
            thumbnail: media.type === 'image' ? media.url : undefined,
            type: media.type,
        };

        setPromptHistory(prevHistory => {
            const filteredHistory = prevHistory.filter(p => p.prompt !== newPrompt);
            const updatedHistory = [newItem, ...filteredHistory];
            const finalHistory = updatedHistory.slice(0, PROMPT_HISTORY_LIMIT);
            localStorage.setItem('promptHistory', JSON.stringify(finalHistory));
            return finalHistory;
        });
    }, []);

    const handleDeleteFromHistory = useCallback((idToDelete: number) => {
        setPromptHistory(prevHistory => {
            const updatedHistory = prevHistory.filter(p => p.id !== idToDelete);
            localStorage.setItem('promptHistory', JSON.stringify(updatedHistory));
            return updatedHistory;
        });
    }, []);

    const clearPromptHistory = useCallback(() => {
        setPromptHistory([]);
        localStorage.removeItem('promptHistory');
        setShowPromptHistory(false);
    }, []);


    const pollVideoStatus = useCallback(async (operation: Operation) => {
        let currentOperation = operation;
        let messageIndex = 0;
        const videoLoadingMessages = t('loading.videoMessages');
        
        const intervalId = setInterval(async () => {
            if (currentOperation.done) {
                clearInterval(intervalId);
                return;
            }

            setLoadingMessage(videoLoadingMessages[messageIndex % videoLoadingMessages.length]);
            messageIndex++;

            try {
                currentOperation = await gemini.checkVideoOperation(currentOperation);
                if (currentOperation.done) {
                    clearInterval(intervalId);

                    if (currentOperation.error) {
                        throw new Error(t('errors.videoFailed', { message: currentOperation.error.message }));
                    }
                    
                    setLoadingMessage(t('loading.videoFinalizing'));
                    // FIX: Use optional chaining for the `video` property as it's not guaranteed to be present in the operation response.
                    const uri = currentOperation.response?.generatedVideos?.[0]?.video?.uri;
                    if (uri) {
                        const videoBlob = await gemini.fetchVideoAsBlob(uri);
                        const videoUrl = URL.createObjectURL(videoBlob);
                        
                        const newMedia: GeneratedMedia = { type: 'video', url: videoUrl };
                        setGeneratedMedia(newMedia);
                        
                        const creationState: Creation['state'] = { mode, prompt, negativePrompt, aspectRatio, baseImage, blendImage, seed: null };
                        await db.addCreation({ timestamp: Date.now(), media: newMedia, state: creationState });
                        fetchCreations();
                        updatePromptHistory(prompt, newMedia);
                    } else {
                        throw new Error(t('errors.videoUriError'));
                    }
                    setIsLoading(false);
                }
            } catch (err) {
                console.error(err);
                setError(err instanceof Error ? err.message : String(err));
                setIsLoading(false);
                clearInterval(intervalId);
            }
        }, 10000); // Poll every 10 seconds
    }, [mode, prompt, negativePrompt, aspectRatio, baseImage, blendImage, fetchCreations, updatePromptHistory, t]);

    const handleGenerate = async () => {
        if (isLoading || !prompt) return;

        setIsLoading(true);
        setError(null);
        setGeneratedMedia(null);

        const parsedSeed = seed ? parseInt(seed, 10) : null;
        const creationState: Creation['state'] = { mode, prompt, negativePrompt, aspectRatio, baseImage, blendImage, seed: parsedSeed };

        try {
            let newMedia: GeneratedMedia | null = null;

            if (mode === ModeEnum.Image) {
                let result;
                if (isEditing && baseImage) {
                    setLoadingMessage(t('loading.edit'));
                    result = await gemini.editImage(prompt, baseImage, blendImage);
                } else {
                    setLoadingMessage(t('loading.image'));
                    result = { imageBase64: (await gemini.generateImage(prompt, negativePrompt, aspectRatio, parsedSeed)).imageBase64 };
                }
                const imageUrl = `data:image/jpeg;base64,${result.imageBase64}`;
                newMedia = { type: 'image', url: imageUrl, text: result.text, base64: result.imageBase64 };
            } else { // Video mode
                setLoadingMessage(t('loading.videoInit'));
                // Ensure seed is null for video state
                creationState.seed = null;
                const operation = await gemini.generateVideo(prompt, baseImage);
                pollVideoStatus(operation);
                // The rest is handled by polling, so we return early
                return;
            }
            
            setGeneratedMedia(newMedia);
            if (newMedia) {
                await db.addCreation({ timestamp: Date.now(), media: newMedia, state: creationState });
                fetchCreations();
                updatePromptHistory(prompt, newMedia);
            }

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : String(err));
            setIsLoading(false);
        } finally {
            // Don't set isLoading to false for video, polling does that
            if (mode === ModeEnum.Image) {
                setIsLoading(false);
            }
        }
    };
    
    const handleTranslate = useCallback(async (text: string, setText: (s:string)=>void) => {
        if (!text) return;
        try {
            const translated = await gemini.translateText(text);
            setText(translated);
        } catch (err) {
            console.error(err);
            setError(t('errors.translationFailed'));
        }
    }, [t]);

    const reloadCreation = useCallback((creation: Creation) => {
        setMode(creation.state.mode);
        setPrompt(creation.state.prompt);
        setNegativePrompt(creation.state.negativePrompt);
        setAspectRatio(creation.state.aspectRatio);
        setBaseImage(creation.state.baseImage);
        setBlendImage(creation.state.blendImage);
        setSeed(creation.state.seed?.toString() || '');
        setGeneratedMedia(creation.media);
        setIsGalleryOpen(false);
    }, []);

    const deleteCreation = useCallback(async (id: number) => {
        await db.deleteCreation(id);
        fetchCreations();
    }, [fetchCreations]);

    const handleStartEdit = (media: GeneratedMedia) => {
        if (media.type === 'image' && media.base64) {
            setImageToEdit(media);
            setIsImageEditorOpen(true);
        }
    };

    const handleEditComplete = async (result: { imageBase64: string, text?: string }, newPrompt: string) => {
        setIsLoading(true);
        setLoadingMessage(t('loading.videoFinalizing'));
        setIsImageEditorOpen(false);

        // Clear saved state for the editor session
        setSavedEditorState(null);
        setSavedEditorStateForId(null);

        const imageUrl = `data:image/jpeg;base64,${result.imageBase64}`;
        const newMedia: GeneratedMedia = { type: 'image', url: imageUrl, text: result.text, base64: result.imageBase64 };
        
        setGeneratedMedia(newMedia);
        
        const originalBaseImage = imageToEdit?.base64 ? {
            base64: imageToEdit.base64,
            mimeType: 'image/jpeg',
            name: 'edited-image.jpg'
        } : null;

        const creationState: Creation['state'] = {
            mode: ModeEnum.Image,
            prompt: newPrompt,
            negativePrompt: '', // Not applicable for inpainting result
            aspectRatio: aspectRatio, // Preserve aspect ratio from main form
            baseImage: originalBaseImage, // The original image is the base for this new creation
            blendImage: null,
            seed: null, // Edits don't use the main seed control
        };
        
        await db.addCreation({ timestamp: Date.now(), media: newMedia, state: creationState });
        await fetchCreations();
        updatePromptHistory(newPrompt, newMedia);
        
        setIsLoading(false);
        setImageToEdit(null);
    };


    return (
        <>
            <div className="min-h-screen bg-brand-bg flex flex-col">
                <header className="py-4 px-8 flex justify-between items-center border-b border-slate-800">
                    <h1 className="text-2xl font-bold">🍌 <span className="text-brand-yellow">{t('header.title')}</span> Studio</h1>
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsGalleryOpen(true)} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-md font-semibold transition-colors">
                            {t('header.galleryButton')}
                        </button>
                        <LanguageSwitcher />
                    </div>
                </header>
                
                <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
                    {/* Control Panel */}
                    <div className="lg:col-span-1 xl:col-span-1 bg-slate-900 rounded-lg p-6 flex flex-col space-y-6 overflow-y-auto">
                        <ModeToggle mode={mode} setMode={setMode} disabled={isLoading} />
                        
                        <div className="relative">
                            <label htmlFor="prompt" className="block text-sm font-medium text-slate-300 mb-1">{t('controls.promptLabel')}</label>
                            <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4}
                                className="w-full bg-slate-800 border border-slate-700 rounded-md p-2 pr-24 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                                placeholder={mode === ModeEnum.Video ? t('controls.promptPlaceholderVideo') : t('controls.promptPlaceholderImage')}
                            />
                            <div className="absolute top-8 right-2 flex flex-col gap-1.5">
                                <button onClick={() => setShowPromptHistory(!showPromptHistory)} title={t('controls.promptHistoryTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><HistoryIcon /></button>
                                <button onClick={() => setIsBuilderOpen(true)} title={t('controls.promptBuilderTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><WandIcon /></button>
                                <button onClick={() => setIsEditorOpen(true)} title={t('controls.expandTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><ExpandIcon /></button>
                                <button onClick={() => setIsHelperOpen(true)} title={t('controls.promptingTipsTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><LightbulbIcon /></button>
                                <button onClick={() => handleTranslate(prompt, setPrompt)} title={t('controls.translateTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><TranslateIcon /></button>
                            </div>

                            {showPromptHistory && (
                                <div ref={historyRef} className="absolute z-20 top-full mt-2 w-full bg-slate-800 border border-slate-700 rounded-lg shadow-lg max-h-72 flex flex-col animate-fade-in">
                                    <div className="flex-grow overflow-y-auto p-2">
                                        {promptHistory.length > 0 ? (
                                            <ul>
                                                {promptHistory.map((item) => (
                                                    <li key={item.id} className="group flex items-center text-sm text-slate-300 p-2 rounded-md hover:bg-slate-700 cursor-pointer"
                                                        onClick={() => { setPrompt(item.prompt); setShowPromptHistory(false); }}>
                                                        
                                                        {item.thumbnail ? (
                                                            <img src={item.thumbnail} alt="thumbnail" className="w-10 h-10 rounded-md object-cover mr-3 flex-shrink-0" />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-md bg-slate-700 flex items-center justify-center mr-3 flex-shrink-0">
                                                                {item.type === 'video' && <PlayIcon className="w-5 h-5 text-slate-400" />}
                                                            </div>
                                                        )}

                                                        <p className="truncate flex-grow pr-2">{item.prompt}</p>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteFromHistory(item.id); }}
                                                            className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 flex-shrink-0"
                                                            title={t('promptHistory.deleteTitle')}
                                                        >
                                                            <CloseIcon className="w-4 h-4" />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm text-slate-500 text-center p-4">{t('promptHistory.empty')}</p>
                                        )}
                                    </div>
                                    {promptHistory.length > 0 && (
                                        <div className="border-t border-slate-700 mt-auto p-2">
                                            <button onClick={clearPromptHistory} className="w-full text-center text-sm text-red-400 hover:bg-red-900/50 p-2 rounded-md transition-colors">
                                                {t('promptHistory.clearAll')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {mode === ModeEnum.Image && !isEditing && (
                            <div className="relative">
                                <label htmlFor="negativePrompt" className="block text-sm font-medium text-slate-300 mb-1">{t('controls.negativePromptLabel')}</label>
                                <textarea id="negativePrompt" value={negativePrompt} onChange={(e) => setNegativePrompt(e.target.value)} rows={2}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-md p-2 pr-10 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                                    placeholder={t('controls.negativePromptPlaceholder')}
                                />
                                <div className="absolute top-8 right-2">
                                    <button onClick={() => handleTranslate(negativePrompt, setNegativePrompt)} title={t('controls.translateTitle')} className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md"><TranslateIcon /></button>
                                </div>
                            </div>
                        )}
                        
                        {(mode === ModeEnum.Image || mode === ModeEnum.Video) && (
                            <ImageUploader id="baseImage" label={t('controls.baseImageLabel')} image={baseImage} onImageUpload={setBaseImage} />
                        )}

                        {isEditing && (
                            <ImageUploader id="blendImage" label={t('controls.blendImageLabel')} image={blendImage} onImageUpload={setBlendImage} />
                        )}
                        
                        {mode === ModeEnum.Image && !isEditing && (
                            <AspectRatioSelector selected={aspectRatio} onSelect={setAspectRatio} />
                        )}
                        
                        {mode === ModeEnum.Image && !isEditing && (
                            <div className="bg-slate-800 rounded-lg transition-all duration-300">
                                <button
                                    onClick={() => setShowAdvanced(!showAdvanced)}
                                    className="w-full flex justify-between items-center p-3 font-semibold text-slate-300 hover:bg-slate-700/50 rounded-lg"
                                    aria-expanded={showAdvanced}
                                >
                                    <span className="flex items-center gap-2">
                                        <SlidersIcon className="w-5 h-5" />
                                        {t('controls.advancedSettingsTitle')}
                                    </span>
                                    <ChevronDownIcon className={`w-5 h-5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                                </button>
                                {showAdvanced && (
                                    <div className="p-4 border-t border-slate-700 space-y-4 animate-fade-in">
                                        <div>
                                            <label htmlFor="seed" className="block text-sm font-medium text-slate-300 mb-1">{t('controls.seedLabel')}</label>
                                            <div className="relative flex items-center">
                                                <input
                                                    id="seed"
                                                    type="text"
                                                    pattern="\d*"
                                                    value={seed}
                                                    onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))}
                                                    className="w-full bg-slate-700 border border-slate-600 rounded-md p-2 pr-12 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                                                    placeholder={t('controls.seedPlaceholder')}
                                                />
                                                <button
                                                    onClick={() => setSeed(Math.floor(Math.random() * 2**32).toString())}
                                                    title={t('controls.seedRandomButtonTitle')}
                                                    className="absolute right-2 p-1.5 bg-slate-600 hover:bg-slate-500 rounded-md text-slate-300 hover:text-white"
                                                >
                                                    <DiceIcon className="w-5 h-5" />
                                                </button>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">{t('controls.seedDescription')}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}


                        <div className="flex-grow"></div>

                        {error && <p className="text-red-400 text-sm bg-red-900/50 p-3 rounded-md">{error}</p>}
                        
                        <div className="space-y-3">
                            <button onClick={handleGenerate} disabled={isLoading || !prompt} className="w-full flex items-center justify-center py-3 px-4 bg-brand-yellow text-slate-900 font-bold rounded-md hover:bg-yellow-300 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors">
                                {isLoading ? <SpinnerIcon /> : buttonText}
                            </button>
                            <button onClick={clearAll} disabled={isLoading} className="w-full py-2 px-4 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold rounded-md disabled:opacity-50 transition-colors">
                                {t('controls.clearAllButton')}
                            </button>
                        </div>
                    </div>
                    
                    {/* Media Display */}
                    <div className="lg:col-span-2 xl:col-span-3 bg-slate-900/50 border border-slate-800 rounded-lg flex items-center justify-center">
                        <MediaDisplay media={generatedMedia} isLoading={isLoading} loadingMessage={loadingMessage} onUseAsBase={handleUseAsBase} onEdit={handleStartEdit} />
                    </div>
                </main>
            </div>
            
            {/* Modals */}
            <PromptEditorModal isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} prompt={prompt} setPrompt={setPrompt} />
            <GalleryModal isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} creations={creations} onReload={reloadCreation} onDelete={deleteCreation}/>
            <PromptBuilderModal 
                isOpen={isBuilderOpen}
                onClose={() => setIsBuilderOpen(false)}
                onPromptGenerated={(newPrompt) => {
                    setPrompt(newPrompt);
                    setIsBuilderOpen(false);
                }}
            />
            <PromptHelperModal isOpen={isHelperOpen} onClose={() => setIsHelperOpen(false)} />
            <ImageEditorModal
                isOpen={isImageEditorOpen}
                onClose={() => setIsImageEditorOpen(false)}
                mediaToEdit={imageToEdit}
                onEditComplete={handleEditComplete}
                savedState={savedEditorStateForId === imageToEdit?.url ? savedEditorState : null}
                onSaveState={(state) => {
                    setSavedEditorState(state);
                    setSavedEditorStateForId(imageToEdit?.url ?? null);
                }}
            />
        </>
    );
}