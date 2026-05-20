import { create } from 'zustand';

export interface CodeFile {
  name: string;
  content: string;
  originalContent?: string;
  language: string;
  x: number;
  y: number;
}

interface ChatStore {
  files: Record<string, CodeFile>;
  fileOrder: string[]; 
  activeFile: string | null;
  activeDiffMode: boolean;
  tool: 'select' | 'hand' | 'pencil';
  designMode: boolean;
  drawings: string[]; // SVG path data
  selectedFiles: string[];
  setFiles: (files: Record<string, CodeFile>) => void;
  setDesignMode: (mode: boolean) => void;
  addDrawing: (path: string) => void;
  addFile: (file: CodeFile) => void;
  clearStore: () => void;
  updateFilePosition: (name: string, x: number, y: number) => void;
  moveSelectedFiles: (dx: number, dy: number) => void;
  setActiveFile: (name: string | null, isDiff?: boolean) => void;
  setSelectedFiles: (names: string[]) => void;
  toggleFileSelection: (name: string) => void;
  setTool: (tool: 'select' | 'hand' | 'pencil') => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  files: {},
  fileOrder: [],
  activeFile: null,
  activeDiffMode: false,
  tool: 'select',
  designMode: false,
  drawings: [],
  selectedFiles: [],
  setFiles: (files) => set({ 
    files, 
    fileOrder: Object.keys(files) 
  }),
  setDesignMode: (designMode) => set({ designMode }),
  addDrawing: (path) => set((state) => ({ 
    drawings: [...state.drawings, path] 
  })),
  addFile: (file) => set((state) => {
    const existingFile = state.files[file.name];
    const exists = !!existingFile;
    const isDifferent = exists && existingFile.content !== file.content;
    
    return {
      files: {
        ...state.files,
        [file.name]: exists 
          ? { 
              ...existingFile, 
              content: file.content,
              originalContent: isDifferent ? existingFile.content : existingFile.originalContent
            } 
          : file
      },
      fileOrder: exists ? state.fileOrder : [...state.fileOrder, file.name]
    };
  }),
  clearStore: () => set({ 
    files: {}, 
    fileOrder: [], 
    activeFile: null, 
    activeDiffMode: false,
    drawings: [] 
  }),
  updateFilePosition: (name, x, y) => set((state) => {
    if (!state.files[name]) return state;
    return {
      files: {
        ...state.files,
        [name]: { ...state.files[name], x, y }
      }
    };
  }),
  moveSelectedFiles: (dx, dy) => set((state) => {
    const newFiles = { ...state.files };
    state.selectedFiles.forEach(name => {
      if (newFiles[name]) {
        newFiles[name] = { ...newFiles[name], x: newFiles[name].x + dx, y: newFiles[name].y + dy };
      }
    });
    return { files: newFiles };
  }),
  setActiveFile: (name, isDiff = false) => set({ activeFile: name, activeDiffMode: isDiff }),
  setSelectedFiles: (names) => set({ selectedFiles: names }),
  toggleFileSelection: (name) => set((state) => ({
    selectedFiles: state.selectedFiles.includes(name)
      ? state.selectedFiles.filter(n => n !== name)
      : [...state.selectedFiles, name]
  })),
  setTool: (tool) => set({ tool }),
}));
