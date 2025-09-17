import React, { useState, useCallback, useEffect } from 'react';
import { CloseIcon, SpinnerIcon } from '../icons';
import * as gemini from '../../services/gemini';
import { useI18n } from '../../hooks/useI18n';

interface PromptBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPromptGenerated: (prompt: string) => void;
}

const StepIndicator: React.FC<{ currentStep: number }> = ({ currentStep }) => {
    const { t } = useI18n();
    const steps = t('modals.promptBuilder.steps');
    return (
        <div className="flex justify-center items-center space-x-2 mb-6">
            {steps.map((title: string, index: number) => {
                const stepNumber = index + 1;
                const isCompleted = currentStep > stepNumber;
                const isActive = currentStep === stepNumber;
                
                return (
                    <React.Fragment key={stepNumber}>
                        <div className="flex items-center">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                                ${isActive ? 'bg-brand-yellow text-slate-900' : ''}
                                ${isCompleted ? 'bg-green-500 text-white' : ''}
                                ${!isActive && !isCompleted ? 'bg-slate-700 text-slate-400' : ''}
                            `}>
                                {isCompleted ? '✓' : stepNumber}
                            </div>
                            <p className={`ml-2 text-sm font-semibold ${isActive ? 'text-brand-yellow' : 'text-slate-400'}`}>{title}</p>
                        </div>
                        {stepNumber < steps.length && <div className="flex-1 h-px bg-slate-600 mx-2"></div>}
                    </React.Fragment>
                );
            })}
        </div>
    );
};


export const PromptBuilderModal: React.FC<PromptBuilderModalProps> = ({ isOpen, onClose, onPromptGenerated }) => {
    const { t } = useI18n();
    const [currentStep, setCurrentStep] = useState(1);
    const [imageType, setImageType] = useState('');
    const [subject, setSubject] = useState('');
    const [style, setStyle] = useState('');
    const [details, setDetails] = useState('');
    
    const [isBuilding, setIsBuilding] = useState(false);
    const [error, setError] = useState('');
    
    const imageTypes = t('modals.promptBuilder.imageTypes');
    const artStyles = t('modals.promptBuilder.artStyles');

    useEffect(() => {
        if (isOpen) {
            // Reset state when modal opens
            setCurrentStep(1);
            setImageType('');
            setSubject('');
            setStyle('');
            setDetails('');
            setIsBuilding(false);
            setError('');
        }
    }, [isOpen]);

    const handleBuildPrompt = async () => {
        if (!imageType || !subject || !style) return;
        setIsBuilding(true);
        setError('');
        try {
            const promptTemplate = `
                Create a creative, well-structured image generation prompt.
                - Image Type: ${imageType}
                - Subject: ${subject}
                - Style: ${style}
                - Additional Details: ${details}
                Generate only the prompt text itself.
            `;
            const generatedPrompt = await gemini.buildPrompt(promptTemplate);
            onPromptGenerated(generatedPrompt);
        } catch (err) {
            setError(err instanceof Error ? err.message : t('modals.promptBuilder.buildError'));
        } finally {
            setIsBuilding(false);
        }
    };

    const isNextDisabled = () => {
        switch (currentStep) {
            case 1: return !imageType;
            case 2: return !subject.trim();
            case 3: return !style;
            default: return false;
        }
    }

    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <div>
                        <h3 className="text-lg font-semibold mb-4 text-center">{t('modals.promptBuilder.step1Title')}</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {imageTypes.map((type: string) => (
                                <button key={type} onClick={() => setImageType(type)} className={`p-4 rounded-md text-center font-semibold transition-colors ${imageType === type ? 'bg-brand-yellow text-slate-900' : 'bg-slate-700 hover:bg-slate-600'}`}>
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div>
                        <h3 className="text-lg font-semibold mb-4">{t('modals.promptBuilder.step2Title')}</h3>
                        <textarea value={subject} onChange={e => setSubject(e.target.value)} rows={4}
                            className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                            placeholder={t('modals.promptBuilder.step2Placeholder')}
                        />
                    </div>
                );
            case 3:
                 return (
                    <div>
                        <h3 className="text-lg font-semibold mb-4 text-center">{t('modals.promptBuilder.step3Title')}</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {artStyles.map((s: string) => (
                                <button key={s} onClick={() => setStyle(s)} className={`p-3 rounded-md text-center font-semibold transition-colors text-sm ${style === s ? 'bg-brand-yellow text-slate-900' : 'bg-slate-700 hover:bg-slate-600'}`}>
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                );
            case 4:
                return (
                    <div>
                        <h3 className="text-lg font-semibold mb-4">{t('modals.promptBuilder.step4Title')}</h3>
                        <textarea value={details} onChange={e => setDetails(e.target.value)} rows={4}
                            className="w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow"
                            placeholder={t('modals.promptBuilder.step4Placeholder')}
                        />
                    </div>
                );
            default: return null;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
            <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl flex flex-col p-6" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-brand-yellow">{t('modals.promptBuilder.title')}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <CloseIcon />
                    </button>
                </div>

                <StepIndicator currentStep={currentStep} />
                
                <div className="flex-grow my-6 min-h-[150px]">
                    {renderStepContent()}
                </div>

                {error && <p className="text-red-400 text-sm bg-red-900/50 p-3 rounded-md mb-4">{error}</p>}
                
                <div className="flex justify-between items-center">
                    <button onClick={() => setCurrentStep(s => s - 1)} disabled={currentStep === 1 || isBuilding}
                        className="px-6 py-2 bg-slate-600 hover:bg-slate-500 font-bold rounded-md disabled:opacity-50 transition-colors">
                        {t('modals.promptBuilder.backButton')}
                    </button>
                    {currentStep < 4 ? (
                        <button onClick={() => setCurrentStep(s => s + 1)} disabled={isNextDisabled()}
                            className="px-6 py-2 bg-brand-yellow text-slate-900 font-bold rounded-md hover:bg-yellow-300 disabled:bg-slate-600 transition-colors">
                            {t('modals.promptBuilder.nextButton')}
                        </button>
                    ) : (
                        <button onClick={handleBuildPrompt} disabled={isBuilding || isNextDisabled()}
                            className="px-6 py-2 w-36 flex justify-center items-center bg-green-500 hover:bg-green-400 text-white font-bold rounded-md disabled:bg-slate-600 transition-colors">
                            {isBuilding ? <SpinnerIcon /> : t('modals.promptBuilder.buildButton')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};