import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { FileData, GeneratedMedia, EditorState } from '../../types';
import * as gemini from '../../services/gemini';
import { CloseIcon, PencilIcon, EraserIcon, SpinnerIcon, OutpaintIcon, EyeIcon, EyeSlashIcon } from '../icons';
import { useI18n } from '../../hooks/useI18n';

interface ImageEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaToEdit: GeneratedMedia | null;
  onEditComplete: (result: { imageBase64: string, text?: string }, newPrompt: string) => void;
  savedState: EditorState | null;
  onSaveState: (state: EditorState) => void;
}

type Tool = 'brush' | 'eraser';
type EditMode = 'inpaint' | 'outpaint';

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({ isOpen, onClose, mediaToEdit, onEditComplete, savedState, onSaveState }) => {
    const { t } = useI18n();
    const [prompt, setPrompt] = useState('');
    const [editMode, setEditMode] = useState<EditMode>('inpaint');
    const [tool, setTool] = useState<Tool>('brush');
    const [brushSize, setBrushSize] = useState(40);
    const [frameSize, setFrameSize] = useState(128);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [isMaskVisible, setIsMaskVisible] = useState(true);

    const imageCanvasRef = useRef<HTMLCanvasElement>(null);
    const maskCanvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawing = useRef(false);
    const lastPos = useRef<{ x: number, y: number } | null>(null);

    const resetCanvases = useCallback(() => {
        const imageCanvas = imageCanvasRef.current;
        const maskCanvas = maskCanvasRef.current;
        if (!imageCanvas || !maskCanvas) return;
        
        const imageCtx = imageCanvas.getContext('2d');
        const maskCtx = maskCanvas.getContext('2d');
        
        imageCtx?.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
        maskCtx?.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    }, []);

    // Effect to restore state from props when modal opens
    useEffect(() => {
        if (isOpen && savedState) {
            setPrompt(savedState.prompt);
            setEditMode(savedState.editMode);
            setTool(savedState.tool);
            setBrushSize(savedState.brushSize);
            setFrameSize(savedState.frameSize);
            setIsMaskVisible(savedState.isMaskVisible);
        }
    }, [isOpen, savedState]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        
        if (!mediaToEdit || !mediaToEdit.base64) {
            resetCanvases();
            setError('');
            // Don't reset prompt or other UI state here, as it might be restored
            return;
        }

        const imageCanvas = imageCanvasRef.current;
        const maskCanvas = maskCanvasRef.current;
        if (!imageCanvas || !maskCanvas) return;
        
        const imageCtx = imageCanvas.getContext('2d');
        const maskCtx = maskCanvas.getContext('2d');
        if (!imageCtx || !maskCtx) return;

        const img = new Image();
        img.src = `data:image/jpeg;base64,${mediaToEdit.base64}`;
        img.onload = () => {
            const container = imageCanvas.parentElement;
            if(!container) return;

            const maxWidth = container.clientWidth;
            const maxHeight = container.clientHeight;
            
            let displayWidth = img.width;
            let displayHeight = img.height;
            let scale = 1;

            if (displayWidth > maxWidth) {
                scale = maxWidth / displayWidth;
                displayWidth = maxWidth;
                displayHeight *= scale;
            }
            if (displayHeight > maxHeight) {
                scale = maxHeight / displayHeight;
                displayHeight = maxHeight;
                displayWidth *= scale;
            }
            imageCanvas.dataset.scale = scale.toString();
            
            resetCanvases();
            const currentEditMode = savedState?.editMode ?? editMode;
            const currentFrameSize = savedState?.frameSize ?? frameSize;


            if (currentEditMode === 'inpaint') {
                imageCanvas.width = displayWidth;
                imageCanvas.height = displayHeight;
                maskCanvas.width = displayWidth;
                maskCanvas.height = displayHeight;
                imageCtx.drawImage(img, 0, 0, displayWidth, displayHeight);
            } else { // outpaint
                const scaledFrame = currentFrameSize * scale;
                const canvasWidth = displayWidth + 2 * scaledFrame;
                const canvasHeight = displayHeight + 2 * scaledFrame;
                imageCanvas.width = canvasWidth;
                imageCanvas.height = canvasHeight;
                maskCanvas.width = canvasWidth;
                maskCanvas.height = canvasHeight;

                imageCtx.drawImage(img, scaledFrame, scaledFrame, displayWidth, displayHeight);
                
                maskCtx.fillStyle = 'rgba(249, 229, 71, 0.3)'; // brand-yellow with opacity
                maskCtx.fillRect(0, 0, canvasWidth, canvasHeight);
                maskCtx.clearRect(scaledFrame, scaledFrame, displayWidth, displayHeight);
            }

            // Restore mask from saved state
            if (savedState && savedState.maskDataUrl) {
                const maskImg = new Image();
                maskImg.src = savedState.maskDataUrl;
                maskImg.onload = () => {
                    maskCtx.drawImage(maskImg, 0, 0, maskCanvas.width, maskCanvas.height);
                };
            }
        };
    }, [isOpen, mediaToEdit, editMode, frameSize, savedState, resetCanvases]);
    
    const getMousePos = (canvas: HTMLCanvasElement, e: MouseEvent | React.MouseEvent): { x: number, y: number } => {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    const draw = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!isDrawing.current || editMode !== 'inpaint') return;
        const canvas = maskCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const pos = getMousePos(canvas, e);
        if (!ctx || !lastPos.current) return;

        ctx.strokeStyle = '#F9E547';
        ctx.fillStyle = '#F9E547';
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.globalCompositeOperation = tool === 'brush' ? 'source-over' : 'destination-out';
        
        ctx.beginPath();
        ctx.moveTo(lastPos.current.x, lastPos.current.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        lastPos.current = pos;
    }, [brushSize, tool, editMode]);

    const startDrawing = useCallback((e: React.MouseEvent) => {
        if(editMode !== 'inpaint') return;
        const canvas = maskCanvasRef.current;
        if (!canvas) return;
        isDrawing.current = true;
        lastPos.current = getMousePos(canvas, e);
        draw(e); // Draw a dot on click
    }, [draw, editMode]);
    
    const stopDrawing = useCallback(() => {
        isDrawing.current = false;
        lastPos.current = null;
    }, []);

    const handleGenerate = async () => {
        if (!prompt || !mediaToEdit?.base64) {
            setError(t('errors.imageEditor.promptRequired'));
            return;
        }
        setIsLoading(true);
        setError('');

        try {
            const baseImageFile: FileData = {
                base64: mediaToEdit.base64,
                mimeType: 'image/jpeg',
                name: 'base-image.jpg'
            };
            let maskImageFile: FileData;
            let finalPrompt = prompt;

            const img = new Image();
            img.src = `data:image/jpeg;base64,${mediaToEdit.base64}`;
            await new Promise(resolve => { img.onload = resolve });

            if(editMode === 'inpaint') {
                const maskCanvas = maskCanvasRef.current;
                if (!maskCanvas) throw new Error(t('errors.imageEditor.maskNotFound'));
                
                const exportCanvas = document.createElement('canvas');
                exportCanvas.width = img.width;
                exportCanvas.height = img.height;
                const exportCtx = exportCanvas.getContext('2d');
                if(!exportCtx) throw new Error(t('errors.imageEditor.exportContextError'));

                exportCtx.drawImage(maskCanvas, 0, 0, img.width, img.height);
                
                const maskBase64 = exportCanvas.toDataURL('image/png').split(',')[1];
                maskImageFile = { base64: maskBase64, mimeType: 'image/png', name: 'mask.png' };

            } else { // outpaint
                const finalWidth = img.width + 2 * frameSize;
                const finalHeight = img.height + 2 * frameSize;

                // Create base image with padding
                const baseCanvas = document.createElement('canvas');
                baseCanvas.width = finalWidth;
                baseCanvas.height = finalHeight;
                const baseCtx = baseCanvas.getContext('2d');
                if(!baseCtx) throw new Error(t('errors.imageEditor.baseContextError'));
                baseCtx.drawImage(img, frameSize, frameSize);
                
                baseImageFile.base64 = baseCanvas.toDataURL('image/png').split(',')[1];
                baseImageFile.mimeType = 'image/png';
                baseImageFile.name = 'outpaint-base.png';

                // Create mask for outpainting area
                const maskCanvas = document.createElement('canvas');
                maskCanvas.width = finalWidth;
                maskCanvas.height = finalHeight;
                const maskCtx = maskCanvas.getContext('2d');
                if(!maskCtx) throw new Error(t('errors.imageEditor.maskContextError'));

                maskCtx.fillStyle = '#FFFFFF'; // White area to generate
                maskCtx.fillRect(0, 0, finalWidth, finalHeight);
                maskCtx.fillStyle = '#000000'; // Black area to keep
                maskCtx.fillRect(frameSize, frameSize, img.width, img.height);
                
                maskImageFile = {
                    base64: maskCanvas.toDataURL('image/png').split(',')[1],
                    mimeType: 'image/png',
                    name: 'mask.png'
                };
            }

            const result = await gemini.inpaintImage(finalPrompt, baseImageFile, maskImageFile);
            onEditComplete(result, finalPrompt);

        } catch (err) {
            setError(err instanceof Error ? err.message : t('errors.imageEditor.editFailed'));
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleClose = () => {
        const maskCanvas = maskCanvasRef.current;
        // Check if canvas has been drawn on
        const hasDrawing = maskCanvas && maskCanvas.getContext('2d')?.getImageData(0,0,maskCanvas.width, maskCanvas.height).data.some(channel => channel !== 0);
        const maskDataUrl = hasDrawing ? maskCanvas.toDataURL() : null;

        const currentState: EditorState = {
            prompt,
            editMode,
            tool,
            brushSize,
            frameSize,
            isMaskVisible,
            maskDataUrl,
        };
        onSaveState(currentState);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in" onClick={handleClose}>
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-6xl h-[95vh] flex flex-col p-4" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4 px-2">
                    <h2 className="text-2xl font-bold text-brand-yellow">{t('modals.imageEditor.title')}</h2>
                    <button onClick={handleClose} className="text-slate-400 hover:text-white" disabled={isLoading}>
                        <CloseIcon />
                    </button>
                </div>
                <div className="flex-grow flex gap-4 min-h-0">
                    {/* Canvas Area */}
                    <div className="w-2/3 bg-slate-900 rounded-md flex items-center justify-center overflow-hidden relative">
                        <canvas ref={imageCanvasRef} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        <canvas 
                            ref={maskCanvasRef}
                            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity ${editMode === 'inpaint' ? `cursor-crosshair ${isMaskVisible ? 'opacity-50' : 'opacity-0'}` : 'opacity-100'}`}
                            onMouseDown={startDrawing}
                            onMouseMove={(e) => draw(e.nativeEvent)}
                            onMouseUp={stopDrawing}
                            onMouseLeave={stopDrawing}
                        />
                    </div>

                    {/* Controls Area */}
                    <div className="w-1/3 flex flex-col space-y-4">
                        <div className="bg-slate-900 p-4 rounded-md">
                            <h3 className="text-lg font-semibold mb-3">{t('modals.imageEditor.modeLabel')}</h3>
                             <div className="flex w-full p-1 bg-slate-800 rounded-full">
                                <button onClick={() => setEditMode('inpaint')} className={`w-1/2 py-2 rounded-full flex items-center justify-center gap-2 transition-colors ${editMode === 'inpaint' ? 'bg-brand-yellow text-slate-900' : 'hover:bg-slate-700'}`}>
                                    <PencilIcon className="w-5 h-5"/> {t('modals.imageEditor.genFillMode')}
                                </button>
                                <button onClick={() => setEditMode('outpaint')} className={`w-1/2 py-2 rounded-full flex items-center justify-center gap-2 transition-colors ${editMode === 'outpaint' ? 'bg-brand-yellow text-slate-900' : 'hover:bg-slate-700'}`}>
                                    <OutpaintIcon className="w-5 h-5"/> {t('modals.imageEditor.outpaintMode')}
                                </button>
                            </div>
                        </div>

                        <div className="bg-slate-900 p-4 rounded-md">
                            <h3 className="text-lg font-semibold mb-3">{t('modals.imageEditor.toolsLabel')}</h3>
                            {editMode === 'inpaint' ? (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <button onClick={() => setTool('brush')} className={`p-2 rounded-md ${tool === 'brush' ? 'bg-brand-yellow text-slate-900' : 'bg-slate-700 hover:bg-slate-600'}`} title={t('modals.imageEditor.brushTitle')}><PencilIcon className="w-5 h-5"/></button>
                                        <button onClick={() => setTool('eraser')} className={`p-2 rounded-md ${tool === 'eraser' ? 'bg-brand-yellow text-slate-900' : 'bg-slate-700 hover:bg-slate-600'}`} title={t('modals.imageEditor.eraserTitle')}><EraserIcon className="w-5 h-5"/></button>
                                        <button onClick={() => setIsMaskVisible(v => !v)} className="p-2 rounded-md bg-slate-700 hover:bg-slate-600" title={isMaskVisible ? t('modals.imageEditor.hideMaskTitle') : t('modals.imageEditor.showMaskTitle')}>
                                            {isMaskVisible ? <EyeSlashIcon className="w-5 h-5"/> : <EyeIcon className="w-5 h-5"/>}
                                        </button>
                                        <div className="flex-grow flex items-center gap-2">
                                            <input type="range" min="5" max="100" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-yellow" />
                                            <span className="text-sm font-mono w-8 text-center">{brushSize}</span>
                                        </div>
                                    </div>
                                    <button onClick={() => maskCanvasRef.current?.getContext('2d')?.clearRect(0,0,maskCanvasRef.current.width, maskCanvasRef.current.height)} className="w-full py-2 bg-slate-700 hover:bg-slate-600 rounded-md text-sm font-semibold">{t('modals.imageEditor.clearMaskButton')}</button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label htmlFor="frameSize" className="text-sm font-medium text-slate-300">{t('modals.imageEditor.frameSizeLabel')}</label>
                                    <div className="flex items-center gap-2">
                                         <input id="frameSize" type="range" min="32" max="512" step="16" value={frameSize} onChange={e => setFrameSize(Number(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-yellow" />
                                         <span className="text-sm font-mono w-12 text-center p-1 bg-slate-800 rounded-md">{frameSize}px</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-slate-900 p-4 rounded-md flex-grow flex flex-col">
                            <label htmlFor="edit-prompt" className="block text-lg font-semibold mb-2">{t('modals.imageEditor.promptLabel')}</label>
                            <textarea
                                id="edit-prompt"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                rows={4}
                                className="w-full bg-slate-800 border border-slate-700 rounded-md p-2 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                                placeholder={editMode === 'inpaint' ? t('modals.imageEditor.promptPlaceholderInpaint') : t('modals.imageEditor.promptPlaceholderOutpaint')}
                            />
                            <div className="flex-grow"></div>
                            {error && <p className="text-red-400 text-sm bg-red-900/50 p-3 rounded-md my-2">{error}</p>}
                            <button onClick={handleGenerate} disabled={isLoading || !prompt} className="w-full flex items-center justify-center mt-2 py-3 px-4 bg-brand-yellow text-slate-900 font-bold rounded-md hover:bg-yellow-300 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors">
                                {isLoading ? <SpinnerIcon /> : t('modals.imageEditor.generateButton')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};