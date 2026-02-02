import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import toast from 'react-hot-toast';

import { editorApi } from '@/services/api';

// Types
export interface Framework {
  name: string;
  detected: boolean;
  confidence: number;
  version: string;
  indicators: string;
}

export interface CSSFile {
  url: string;
  content: string;
  status: 'inline' | 'external' | 'blocked' | 'relative' | 'error';
}

export interface ParsedElement {
  id: string;
  type: 'title' | 'paragraph' | 'button' | 'image' | 'color';
  element: string;
  label: string;
  content: string;
  selector?: string;
  framework?: string[];
  alt?: string;
  cssVariable?: string;
}

export interface ProcessedHTML {
  framework: Framework;
  cssFiles: CSSFile[];
  elements: ParsedElement[];
  cssVariables: Record<string, string>;
  stats: {
    totalElements: number;
    frameworks: string;
    confidence: number;
  };
}

export interface EditorContextType {
  // Current HTML processing
  currentFile: File | null;
  htmlContent: string;
  processedData: ProcessedHTML | null;
  isProcessing: boolean;

  // Editor state
  editorData: Record<string, string>;
  selectedElements: string[];
  previewMode: 'desktop' | 'tablet' | 'mobile';

  // Actions
  processHTMLFile: (file: File) => Promise<void>;
  processHTMLContent: (content: string) => Promise<void>;
  updateElementValue: (elementId: string, value: string) => void;
  toggleElementSelection: (elementId: string) => void;
  setPreviewMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
  generatePreview: () => string;
  createProject: (name: string, description?: string) => Promise<string>;
  resetEditor: () => void;
}

// Create context
const EditorContext = createContext<EditorContextType | undefined>(undefined);

// Provider component
export function EditorProvider({ children }: { children: ReactNode }) {
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [processedData, setProcessedData] = useState<ProcessedHTML | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [editorData, setEditorData] = useState<Record<string, string>>({});
  const [selectedElements, setSelectedElements] = useState<string[]>([]);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const processHTMLFile = useCallback(async (file: File): Promise<void> => {
    try {
      setIsProcessing(true);
      setCurrentFile(file);

      // Read file content
      const content = await readFileContent(file);
      setHtmlContent(content);

      // Process HTML
      const response = await editorApi.processHTML(file);

      if (response.success) {
        setProcessedData(response.data);

        // Initialize editor data
        const initialData: Record<string, string> = {};
        response.data.elements.forEach(element => {
          initialData[element.id] = element.content;
        });
        setEditorData(initialData);

        // Select all elements by default
        setSelectedElements(response.data.elements.map(el => el.id));

        toast.success(
          `HTML processado! ${response.data.elements.length} elementos detectados`
        );
      } else {
        throw new Error(response.error || 'Erro ao processar HTML');
      }
    } catch (error: any) {
      console.error('Error processing HTML file:', error);
      const message = error.response?.data?.message || error.message || 'Erro ao processar arquivo';
      toast.error(message);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const processHTMLContent = useCallback(async (content: string): Promise<void> => {
    try {
      setIsProcessing(true);
      setHtmlContent(content);

      // Process HTML content
      const response = await editorApi.processHTMLContent(content);

      if (response.success) {
        setProcessedData(response.data);

        // Initialize editor data
        const initialData: Record<string, string> = {};
        response.data.elements.forEach(element => {
          initialData[element.id] = element.content;
        });
        setEditorData(initialData);

        // Select all elements by default
        setSelectedElements(response.data.elements.map(el => el.id));

        toast.success(
          `HTML processado! ${response.data.elements.length} elementos detectados`
        );
      } else {
        throw new Error(response.error || 'Erro ao processar HTML');
      }
    } catch (error: any) {
      console.error('Error processing HTML content:', error);
      const message = error.response?.data?.message || error.message || 'Erro ao processar conteúdo';
      toast.error(message);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const updateElementValue = useCallback((elementId: string, value: string): void => {
    setEditorData(prev => ({
      ...prev,
      [elementId]: value
    }));
  }, []);

  const toggleElementSelection = useCallback((elementId: string): void => {
    setSelectedElements(prev => {
      if (prev.includes(elementId)) {
        return prev.filter(id => id !== elementId);
      } else {
        return [...prev, elementId];
      }
    });
  }, []);

  const generatePreview = useCallback((): string => {
    if (!processedData || !htmlContent) {
      return htmlContent;
    }

    let modifiedHTML = htmlContent;

    // Apply changes from editor data
    processedData.elements.forEach(element => {
      const newValue = editorData[element.id];

      if (newValue && newValue !== element.content) {
        // Simple string replacement (in production, you'd use more sophisticated DOM manipulation)
        modifiedHTML = modifiedHTML.replace(element.content, newValue);
      }
    });

    return modifiedHTML;
  }, [htmlContent, processedData, editorData]);

  const createProject = useCallback(async (name: string, description?: string): Promise<string> => {
    if (!processedData || !htmlContent) {
      throw new Error('Nenhum HTML processado encontrado');
    }

    try {
      const response = await editorApi.createProject({
        name,
        description,
        originalHtml: htmlContent,
        framework: processedData.framework,
        cssFiles: processedData.cssFiles,
        elements: processedData.elements,
      });

      if (response.success) {
        toast.success('Projeto criado com sucesso!');
        return response.project.id;
      } else {
        throw new Error(response.message || 'Erro ao criar projeto');
      }
    } catch (error: any) {
      console.error('Error creating project:', error);
      const message = error.response?.data?.message || error.message || 'Erro ao criar projeto';
      toast.error(message);
      throw error;
    }
  }, [processedData, htmlContent]);

  const resetEditor = useCallback((): void => {
    setCurrentFile(null);
    setHtmlContent('');
    setProcessedData(null);
    setEditorData({});
    setSelectedElements([]);
    setPreviewMode('desktop');
    setIsProcessing(false);
  }, []);

  const value: EditorContextType = {
    currentFile,
    htmlContent,
    processedData,
    isProcessing,
    editorData,
    selectedElements,
    previewMode,
    processHTMLFile,
    processHTMLContent,
    updateElementValue,
    toggleElementSelection,
    setPreviewMode,
    generatePreview,
    createProject,
    resetEditor,
  };

  return (
    <EditorContext.Provider value={value}>
      {children}
    </EditorContext.Provider>
  );
}

// Custom hook
export function useEditor(): EditorContextType {
  const context = useContext(EditorContext);

  if (context === undefined) {
    throw new Error('useEditor must be used within an EditorProvider');
  }

  return context;
}

// Helper function to read file content
function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const content = e.target?.result as string;
      resolve(content);
    };

    reader.onerror = () => {
      reject(new Error('Erro ao ler arquivo'));
    };

    reader.readAsText(file);
  });
}