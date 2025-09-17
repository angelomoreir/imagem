
import React, { useState } from 'react';
import type { Creation } from '../../types';
import { CloseIcon, PlayIcon, ReloadIcon, TrashIcon } from '../icons';
import { useI18n } from '../../hooks/useI18n';

interface GalleryItemProps {
  creation: Creation;
  onReload: (creation: Creation) => void;
  onDelete: (id: number) => void;
}

const GalleryItem: React.FC<GalleryItemProps> = ({ creation, onReload, onDelete }) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const { t } = useI18n();
  
  const handleDeleteClick = () => {
    if(showConfirm && creation.id) {
        onDelete(creation.id);
        setShowConfirm(false);
    } else {
        setShowConfirm(true);
    }
  };

  return (
    <div className="group relative aspect-square bg-slate-800 rounded-lg overflow-hidden cursor-pointer" onMouseLeave={() => setShowConfirm(false)}>
      <img
        src={creation.state.baseImage?.base64 ? `data:${creation.state.baseImage.mimeType};base64,${creation.state.baseImage.base64}` : creation.media.url}
        alt={creation.state.prompt}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
      />
      {creation.media.type === 'video' && (
        <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center">
          <PlayIcon className="w-12 h-12 text-white opacity-80" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent p-2 flex flex-col justify-end">
        <p className="text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 line-clamp-3">{creation.state.prompt}</p>
      </div>
      <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <button onClick={() => onReload(creation)} className="p-2 bg-slate-900/80 hover:bg-brand-yellow hover:text-slate-900 rounded-full text-white" title={t('modals.gallery.reloadTitle')}>
            <ReloadIcon className="w-5 h-5"/>
        </button>
        <div className="relative">
            <button onClick={handleDeleteClick} className={`p-2 rounded-full text-white transition-colors ${showConfirm ? 'bg-red-600' : 'bg-slate-900/80 hover:bg-red-500'}`} title={t('modals.gallery.deleteTitle')}>
                <TrashIcon className="w-5 h-5"/>
            </button>
            {showConfirm && (
                <div className="absolute right-full mr-2 top-0 w-max bg-slate-700 p-2 rounded-md text-xs text-center">
                    {t('modals.gallery.confirmDelete')}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

interface GalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  creations: Creation[];
  onReload: (creation: Creation) => void;
  onDelete: (id: number) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({ isOpen, onClose, creations, onReload, onDelete }) => {
  const { t } = useI18n();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-lg shadow-xl w-full max-w-6xl h-[90vh] flex flex-col p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-brand-yellow">{t('modals.gallery.title')}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <CloseIcon />
          </button>
        </div>
        {creations.length > 0 ? (
          <div className="flex-grow overflow-y-auto pr-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {creations.map((c) => (
                <GalleryItem key={c.id || c.timestamp} creation={c} onReload={onReload} onDelete={onDelete} />
              ))}
            </div>
          </div>
        ) : (
           <div className="flex-grow flex flex-col items-center justify-center text-slate-500">
             <p className="text-2xl mb-2">{t('modals.gallery.emptyTitle')}</p>
             <p>{t('modals.gallery.emptyMessage')}</p>
           </div>
        )}
      </div>
    </div>
  );
};