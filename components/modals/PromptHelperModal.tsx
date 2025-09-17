import React from 'react';
import { CloseIcon } from '../icons';
import { useI18n } from '../../hooks/useI18n';

interface PromptHelperModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PromptSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-6">
        <h3 className="text-xl font-bold text-brand-yellow mb-2 border-b-2 border-slate-700 pb-1">{title}</h3>
        <div className="text-slate-300 space-y-2">{children}</div>
    </div>
);

const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <code className="bg-slate-900 text-brand-yellow px-1.5 py-0.5 rounded-md font-mono text-sm">
        {children}
    </code>
);

export const PromptHelperModal: React.FC<PromptHelperModalProps> = ({ isOpen, onClose }) => {
  const { t } = useI18n();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
        <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-6 border-b border-slate-700">
                <h2 className="text-2xl font-bold">{t('modals.promptHelper.title')}</h2>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                    <CloseIcon />
                </button>
            </div>
            
            <div className="px-6 border-b border-slate-700">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    <button className="py-3 px-1 border-b-2 font-semibold text-brand-yellow border-brand-yellow" aria-current="page">
                        {t('modals.promptHelper.tabTitle')}
                    </button>
                </nav>
            </div>
            
            <div className="flex-grow p-6 overflow-y-auto">
                <PromptSection title={t('modals.promptHelper.coreConceptsTitle')}>
                    <p>{t('modals.promptHelper.coreConceptsIntro')}</p>
                    <ul className="list-disc list-inside space-y-2 pl-2">
                        <li><strong>{t('modals.promptHelper.conceptSubject.title')}</strong> {t('modals.promptHelper.conceptSubject.desc.0')}<Code>a majestic lion</Code>{t('modals.promptHelper.conceptSubject.desc.1')}<Code>a futuristic cityscape</Code>)</li>
                        <li><strong>{t('modals.promptHelper.conceptMedium.title')}</strong> {t('modals.promptHelper.conceptMedium.desc.0')}<Code>photograph</Code>{t('modals.promptHelper.conceptMedium.desc.1')}<Code>oil painting</Code>{t('modals.promptHelper.conceptMedium.desc.2')}<Code>3D render</Code>{t('modals.promptHelper.conceptMedium.desc.3')}<Code>illustration</Code>)</li>
                        <li><strong>{t('modals.promptHelper.conceptStyle.title')}</strong> {t('modals.promptHelper.conceptStyle.desc.0')}<Code>hyperrealistic</Code>{t('modals.promptHelper.conceptStyle.desc.1')}<Code>impressionistic</Code>{t('modals.promptHelper.conceptStyle.desc.2')}<Code>steampunk</Code>{t('modals.promptHelper.conceptStyle.desc.3')}<Code>cyberpunk</Code>)</li>
                        <li><strong>{t('modals.promptHelper.conceptLighting.title')}</strong> {t('modals.promptHelper.conceptLighting.desc.0')}<Code>cinematic lighting</Code>{t('modals.promptHelper.conceptLighting.desc.1')}<Code>soft morning light</Code>{t('modals.promptHelper.conceptLighting.desc.2')}<Code>dramatic shadows</Code>)</li>
                        <li><strong>{t('modals.promptHelper.conceptColor.title')}</strong> {t('modals.promptHelper.conceptColor.desc.0')}<Code>vibrant neon colors</Code>{t('modals.promptHelper.conceptColor.desc.1')}<Code>monochromatic blue tones</Code>)</li>
                        <li><strong>{t('modals.promptHelper.conceptComposition.title')}</strong> {t('modals.promptHelper.conceptComposition.desc.0')}<Code>wide-angle shot</Code>{t('modals.promptHelper.conceptComposition.desc.1')}<Code>close-up portrait</Code>{t('modals.promptHelper.conceptComposition.desc.2')}<Code>from above</Code>)</li>
                    </ul>
                </PromptSection>

                <PromptSection title={t('modals.promptHelper.examplesTitle')}>
                    <div className="bg-slate-900 p-4 rounded-lg mb-4">
                        <h4 className="font-semibold text-lg mb-2">{t('modals.promptHelper.imageExampleTitle')}</h4>
                        <p className="mb-2"><strong>{t('modals.promptHelper.promptLabel')}</strong></p>
                        <p className="italic text-slate-300 mb-3 pl-2 border-l-4 border-brand-yellow">
                           {t('modals.promptHelper.imageExample.prompt')}
                        </p>
                        <p><strong>{t('modals.promptHelper.breakdownLabel')}</strong></p>
                        <ul className="text-sm list-disc list-inside">
                           <li><strong>{t('modals.promptHelper.conceptMedium.title')}</strong> {t('modals.promptHelper.imageExample.breakdown.medium')}</li>
                           <li><strong>{t('modals.promptHelper.conceptSubject.title')}</strong> {t('modals.promptHelper.imageExample.breakdown.subject')}</li>
                           <li><strong>{t('modals.promptHelper.imageExample.breakdown.environment.title')}</strong> {t('modals.promptHelper.imageExample.breakdown.environment.value')}</li>
                           <li><strong>{t('modals.promptHelper.conceptLighting.title')}</strong> {t('modals.promptHelper.imageExample.breakdown.lighting')}</li>
                           <li><strong>{t('modals.promptHelper.conceptComposition.title')}</strong> {t('modals.promptHelper.imageExample.breakdown.composition')}</li>
                        </ul>
                    </div>
                    <div className="bg-slate-900 p-4 rounded-lg">
                        <h4 className="font-semibold text-lg mb-2">{t('modals.promptHelper.videoExampleTitle')}</h4>
                        <p className="mb-2"><strong>{t('modals.promptHelper.promptLabel')}</strong></p>
                        <p className="italic text-slate-300 mb-3 pl-2 border-l-4 border-brand-yellow">
                            {t('modals.promptHelper.videoExample.prompt')}
                        </p>
                        <p><strong>{t('modals.promptHelper.breakdownLabel')}</strong></p>
                        <ul className="text-sm list-disc list-inside">
                            <li><strong>{t('modals.promptHelper.videoExample.breakdown.action.title')}</strong> {t('modals.promptHelper.videoExample.breakdown.action.value')}</li>
                            <li><strong>{t('modals.promptHelper.imageExample.breakdown.environment.title')}</strong> {t('modals.promptHelper.videoExample.breakdown.environment.value')}</li>
                            <li><strong>{t('modals.promptHelper.videoExample.breakdown.details.title')}</strong> {t('modals.promptHelper.videoExample.breakdown.details.value')}</li>
                        </ul>
                    </div>
                </PromptSection>

                <PromptSection title={t('modals.promptHelper.bestPracticesTitle')}>
                    <ul className="list-disc list-inside space-y-2 pl-2">
                        <li><strong>{t('modals.promptHelper.practiceSpecific.title')}</strong> {t('modals.promptHelper.practiceSpecific.desc.0')}<Code>a car</Code>{t('modals.promptHelper.practiceSpecific.desc.1')}<Code>a vintage red sports car from the 1960s</Code>.</li>
                        <li><strong>{t('modals.promptHelper.practiceAdjectives.title')}</strong> {t('modals.promptHelper.practiceAdjectives.desc.0')}<Code>majestic</Code>{t('modals.promptHelper.practiceAdjectives.desc.1')}<Code>serene</Code>{t('modals.promptHelper.practiceAdjectives.desc.2')}<Code>chaotic</Code>{t('modals.promptHelper.practiceAdjectives.desc.3')}<Code>eerie</Code>{t('modals.promptHelper.practiceAdjectives.desc.4')}</li>
                        <li><strong>{t('modals.promptHelper.practiceCombine.title')}</strong> {t('modals.promptHelper.practiceCombine.desc.0')}<Code>a steampunk astronaut in a pop art style</Code>.</li>
                        <li><strong>{t('modals.promptHelper.practiceScene.title')}</strong> {t('modals.promptHelper.practiceScene.desc')}</li>
                        <li><strong>{t('modals.promptHelper.practiceNegative.title')}</strong> {t('modals.promptHelper.practiceNegative.desc.0')}<Code>blurry, text, watermark</Code>.</li>
                    </ul>
                </PromptSection>
            </div>
        </div>
    </div>
  );
};