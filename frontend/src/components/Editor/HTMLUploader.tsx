import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { CloudArrowUpIcon, DocumentIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

import { useEditor } from '@/contexts/EditorContext';

interface HTMLUploaderProps {
  onFileProcessed?: () => void;
}

const HTMLUploader: React.FC<HTMLUploaderProps> = ({ onFileProcessed }) => {
  const { processHTMLFile, isProcessing } = useEditor();
  const [uploadProgress, setUploadProgress] = useState(0);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];

      if (!file) return;

      // Validate file type
      if (!file.name.toLowerCase().endsWith('.html') && !file.name.toLowerCase().endsWith('.htm')) {
        toast.error('Apenas arquivos HTML (.html ou .htm) são aceitos');
        return;
      }

      // Validate file size (10MB limit)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.error('Arquivo muito grande. Limite de 10MB');
        return;
      }

      try {
        setUploadProgress(0);

        // Simulate upload progress
        const progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90;
            }
            return prev + 10;
          });
        }, 100);

        await processHTMLFile(file);

        setUploadProgress(100);
        setTimeout(() => setUploadProgress(0), 1000);

        if (onFileProcessed) {
          onFileProcessed();
        }
      } catch (error) {
        setUploadProgress(0);
        // Error handling is done in the context
      }
    },
    [processHTMLFile, onFileProcessed]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'text/html': ['.html', '.htm'],
    },
    maxFiles: 1,
    disabled: isProcessing,
  });

  const getDropzoneClass = () => {
    let baseClass = 'dropzone transition-all duration-200 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer';

    if (isDragActive && !isDragReject) {
      baseClass += ' border-primary-400 bg-primary-50';
    } else if (isDragReject) {
      baseClass += ' border-danger-400 bg-danger-50';
    } else if (isProcessing) {
      baseClass += ' border-gray-300 bg-gray-50 cursor-not-allowed opacity-60';
    } else {
      baseClass += ' border-gray-300 hover:border-primary-400 hover:bg-primary-50';
    }

    return baseClass;
  };

  const getIconColor = () => {
    if (isDragActive && !isDragReject) return 'text-primary-500';
    if (isDragReject) return 'text-danger-500';
    if (isProcessing) return 'text-gray-400';
    return 'text-gray-400';
  };

  return (
    <div className="w-full">
      <div {...getRootProps({ className: getDropzoneClass() })}>
        <input {...getInputProps()} />

        <motion.div
          initial={{ scale: 1 }}
          animate={{ scale: isDragActive ? 1.05 : 1 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center"
        >
          {isProcessing ? (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
              <p className="text-lg font-medium text-gray-600 mb-2">Processando HTML...</p>
              {uploadProgress > 0 && (
                <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
                  <motion.div
                    className="bg-primary-600 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              {isDragActive ? (
                <CloudArrowUpIcon className={`h-16 w-16 mb-4 ${getIconColor()}`} />
              ) : (
                <DocumentIcon className={`h-16 w-16 mb-4 ${getIconColor()}`} />
              )}

              <div className="text-center">
                <p className="text-lg font-medium text-gray-900 mb-2">
                  {isDragActive
                    ? isDragReject
                      ? 'Arquivo não suportado'
                      : 'Solte o arquivo aqui'
                    : 'Arraste um arquivo HTML ou clique para selecionar'}
                </p>

                <p className="text-sm text-gray-500 mb-4">
                  Arquivos suportados: .html, .htm (máx. 10MB)
                </p>

                {!isDragActive && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="btn btn-primary"
                    type="button"
                  >
                    Selecionar Arquivo
                  </motion.button>
                )}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Upload Tips */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h4 className="font-medium text-blue-900 mb-2">💡 Dicas para melhores resultados:</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Use HTML bem estruturado com tags semânticas</li>
          <li>• Inclua CSS inline ou em tags &lt;style&gt;</li>
          <li>• Evite JavaScript complexo</li>
          <li>• Frameworks suportados: Bootstrap, Tailwind, Bulma, etc.</li>
        </ul>
      </div>

      {/* Framework Detection Preview */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { name: 'Bootstrap', color: 'bg-purple-100 text-purple-700' },
          { name: 'Tailwind', color: 'bg-cyan-100 text-cyan-700' },
          { name: 'Bulma', color: 'bg-green-100 text-green-700' },
          { name: 'Vanilla', color: 'bg-gray-100 text-gray-700' },
        ].map((framework) => (
          <div key={framework.name} className={`text-center p-3 rounded-lg ${framework.color}`}>
            <div className="text-xs font-medium">{framework.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HTMLUploader;