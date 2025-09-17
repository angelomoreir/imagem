
import React from 'react';
import { CloseIcon } from '../icons';
import { useI18n } from '../../hooks/useI18n';

interface PromptEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  setPrompt: (value: string) => void;
}

export const PromptEditorModal: React.FC<PromptEditorModalProps> = ({ isOpen, onClose, prompt, setPrompt }) => {
  const { t } = useI18n();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl h-3/4 flex flex-col p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-brand-yellow">{t('modals.promptEditor.title')}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <CloseIcon />
          </button>
        </div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="flex-grow w-full bg-slate-900 border border-slate-700 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-brand-yellow focus:border-brand-yellow resize-none"
          placeholder={t('modals.promptEditor.placeholder')}
        />
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-brand-yellow text-slate-900 font-bold rounded-md hover:bg-yellow-300 transition-colors"
          >
            {t('modals.promptEditor.doneButton')}
          </button>
        </div>
      </div>
    </div>
  );
};