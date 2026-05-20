"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { motion, useMotionValue, useDragControls } from "framer-motion";
import { useChatStore, CodeFile } from "@/lib/store";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { MousePointer2, Hand, Maximize2, FileCode, Pencil, GitBranch } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import styles from "./CodeCanvas.module.css";
import { memo } from "react";

function calculateSimpleDiff(oldContent: string = "", newContent: string = "") {
  if (!oldContent) return { added: newContent.split('\n').filter(l => l.trim()).length, removed: 0 };
  const oldLines = oldContent.split('\n').filter(l => l.trim());
  const newLines = newContent.split('\n').filter(l => l.trim());

  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);

  let added = 0;
  let removed = 0;
  newLines.forEach(l => { if (!oldSet.has(l)) added++; });
  oldLines.forEach(l => { if (!newSet.has(l)) removed++; });

  return { added, removed };
}

const CodeNode = memo(({
  file,
  activeFile,
  tool,
  zoom,
  isSelected,
  updateFilePosition,
  moveSelectedFiles,
  setActiveFile,
  setSelectedFiles,
  toggleFileSelection
}: {
  file: CodeFile;
  activeFile: string | null;
  tool: string;
  zoom: number;
  isSelected: boolean;
  updateFilePosition: (name: string, x: number, y: number) => void;
  moveSelectedFiles: (dx: number, dy: number) => void;
  setActiveFile: (name: string | null, isDiff?: boolean) => void;
  setSelectedFiles: (names: string[]) => void;
  toggleFileSelection: (name: string) => void;
}) => {
  const controls = useDragControls();
  const { added, removed } = useMemo(() => calculateSimpleDiff(file.originalContent, file.content), [file.originalContent, file.content]);
  const hasChanges = file.originalContent && (added > 0 || removed > 0);

  return (
    <motion.div
      className={`${styles.node} ${activeFile === file.name ? styles.activeNode : ''} ${isSelected ? styles.selectedNode : ''}`}
      drag={tool === 'select'}
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      onPointerDown={(e) => {
        if (tool !== 'select') return;

        // Start the drag manually
        controls.start(e);

        if (e.shiftKey) {
          toggleFileSelection(file.name);
        } else if (!isSelected) {
          setSelectedFiles([file.name]);
        }
      }}
      onDrag={(e, info) => {
        if (Math.abs(info.delta.x) > 0.01 || Math.abs(info.delta.y) > 0.01) {
          moveSelectedFiles(info.delta.x / zoom, info.delta.y / zoom);
        }
      }}
      onTap={(e) => {
        // If we just clicked without dragging, and not holding shift, ensure this is the only one selected
        if (!(e instanceof MouseEvent && (e as any).shiftKey)) {
          setSelectedFiles([file.name]);
        }
      }}
      style={{
        x: file.x,
        y: file.y,
        position: 'absolute',
        top: 0,
        left: 0,
        touchAction: 'none'
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setActiveFile(file.name, false);
      }}
    >
      <div className={styles.nodeHeader}>
        <div className="flex items-center gap-2">
          <FileCode size={14} className={styles.nodeIcon} />
          <span className={styles.nodeTitle}>{file.name}</span>
        </div>

        {hasChanges && (
          <div className="flex items-center gap-1 ml-auto text-[10px] font-medium" onClick={(e) => {
            e.stopPropagation();
            setActiveFile(file.name, true);
          }}>
            {added > 0 && (
              <span className="px-1.5 py-0.5 rounded-sm bg-green-100 text-green-700 cursor-pointer hover:bg-green-200">
                +{added}
              </span>
            )}
            {removed > 0 && (
              <span className="px-1.5 py-0.5 rounded-sm bg-red-100 text-red-700 cursor-pointer hover:bg-red-200">
                -{removed}
              </span>
            )}
          </div>
        )}
      </div>
      <div className={styles.nodePreview}>
        <SyntaxHighlighter
          language={file.language}
          style={oneLight}
          customStyle={{
            margin: 0,
            padding: 0,
            background: 'transparent',
            fontSize: '8px',
            lineHeight: '1.2',
            overflow: 'hidden',
            height: '80px'
          }}
        >
          {file.content ? file.content.slice(0, 200) + "..." : "..."}
        </SyntaxHighlighter>
      </div>
    </motion.div>
  );
});
CodeNode.displayName = "CodeNode";

export default function CodeCanvas({ isLoading = false }: { isLoading?: boolean }) {
  const {
    files,
    fileOrder,
    activeFile,
    activeDiffMode,
    tool,
    setTool,
    updateFilePosition,
    moveSelectedFiles,
    setActiveFile,
    drawings,
    addDrawing,
    selectedFiles,
    setSelectedFiles,
    toggleFileSelection
  } = useChatStore();

  const { addFile } = useChatStore();

  useEffect(() => {
    if (fileOrder.length > 0) {
      const hasFlow = fileOrder.some(name =>
        name.toLowerCase().includes('flow') ||
        name.toLowerCase().includes('architecture')
      );

      if (!hasFlow) {
        const list = fileOrder.map(name => files[name]).filter(Boolean) as CodeFile[];
        const summary = list.map(f => `- **${f.name}**: ${f.language}`).join('\n');
        addFile({
          name: "Architecture Flow",
          language: "markdown",
          content: `# Project Architecture\n\nThis language project consists of ${list.length} core modules:\n\n${summary}\n\n*Click "Flow" in the toolbar to return here anytime.*`,
          x: -400,
          y: 0
        });
      }
    }
  }, [fileOrder.length, files, addFile]);

  const fileList = useMemo(() => {
    return fileOrder.map(name => files[name]).filter(Boolean) as CodeFile[];
  }, [files, fileOrder]);

  const handleFlow = () => {
    console.log("Flow button clicked");
    const flowFile = fileList.find(f =>
      f.name.toLowerCase().includes('flow') ||
      f.name.toLowerCase().includes('architecture')
    );

    if (flowFile) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        console.log("Centering on flow node:", flowFile.name);
        setPan({
          x: (rect.width / 2) - (flowFile.x * zoom) - (100 * zoom),
          y: (rect.height / 2) - (flowFile.y * zoom) - (80 * zoom)
        });
      }
    } else {
      console.warn("No flow file found to center on.");
    }
  };

  const canvasRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionRect, setSelectionRect] = useState<{ x1: number, y1: number, x2: number, y2: number } | null>(null);
  const [currentPath, setCurrentPath] = useState<string>("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle zooming
  useEffect(() => {
    if (!mounted) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const zoomSpeed = 0.001;
        setZoom(prev => {
          const newZoom = prev - e.deltaY * zoomSpeed;
          return Math.min(Math.max(newZoom, 0.2), 3); // Limit zoom between 20% and 300%
        });
      } else if (tool === 'hand') {
        // Trackpad panning
        e.preventDefault();
        setPan(prev => ({
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY
        }));
      }
    };

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
    }
    return () => canvas?.removeEventListener('wheel', handleWheel);
  }, [tool, mounted]);

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // If clicking on a node, don't start canvas actions (panning/marquee)
    if ((e.target as HTMLElement).closest(`.${styles.node}`)) {
      return;
    }

    if (tool === 'hand' || e.button === 1) { // Middle mouse button
      setIsPanning(true);
    } else if (tool === 'pencil') {
      setIsDrawing(true);
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setCurrentPath(`M ${x} ${y}`);
      }
    } else if (tool === 'select') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setIsSelecting(true);
        setSelectionRect({ x1: x, y1: y, x2: x, y2: y });

        // If not holding shift, clear selection
        if (!e.shiftKey) {
          setSelectedFiles([]);
        }
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan(prev => ({
        x: prev.x + e.movementX,
        y: prev.y + e.movementY
      }));
    } else if (isDrawing && tool === 'pencil') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setCurrentPath(prev => `${prev} L ${x} ${y}`);
      }
    } else if (isSelecting && tool === 'select') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setSelectionRect(prev => prev ? { ...prev, x2: x, y2: y } : null);
      }
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent) => {
    if (isDrawing && currentPath) {
      addDrawing(currentPath);
      setCurrentPath("");
    }

    if (isSelecting && selectionRect) {
      // Calculate which nodes are inside the selection rect
      const xMin = Math.min(selectionRect.x1, selectionRect.x2);
      const xMax = Math.max(selectionRect.x1, selectionRect.x2);
      const yMin = Math.min(selectionRect.y1, selectionRect.y2);
      const yMax = Math.max(selectionRect.y1, selectionRect.y2);

      const newlySelected = fileList.filter(file => {
        // Node dimensions are roughly 200x120 based on CSS
        const nodeWidth = 200;
        const nodeHeight = 120;
        const fileX2 = file.x + nodeWidth;
        const fileY2 = file.y + nodeHeight;

        // Check for overlap
        return (
          file.x < xMax &&
          fileX2 > xMin &&
          file.y < yMax &&
          fileY2 > yMin
        );
      }).map(f => f.name);

      if (e.shiftKey) {
        setSelectedFiles(Array.from(new Set([...selectedFiles, ...newlySelected])));
      } else {
        setSelectedFiles(newlySelected);
      }

      setSelectionRect(null);
    }

    setIsPanning(false);
    setIsDrawing(false);
    setIsSelecting(false);
  };

  if (!mounted) return <div className={styles.container} />;


  return (
    <div
      className={`${styles.container} ${tool === 'hand' ? styles.handTool : ''} ${tool === 'pencil' ? styles.pencilTool : ''}`}
      onMouseDown={handleCanvasMouseDown}
      onMouseMove={handleCanvasMouseMove}
      onMouseUp={handleCanvasMouseUp}
      onMouseLeave={handleCanvasMouseUp}
      ref={canvasRef}
    >
      <div
        className={styles.canvas}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transition: 'none'
        }}
      >
        {/* SVG Drawing Layer */}
        <svg className={styles.connections} style={{ pointerEvents: 'none' }}>
          {/* Connection Lines */}
          {fileList && fileList.length > 1 && fileList.map((file, i) => {
            const next = fileList[i + 1];
            if (!next) return null;
            return (
              <line
                key={`${file.name}-${next.name}`}
                x1={file.x + 100}
                y1={file.y + 50}
                x2={next.x + 100}
                y2={next.y + 50}
                stroke="#e5e5e5"
                strokeWidth="2"
              />
            );
          })}

          {/* Persistent Drawings */}
          {drawings.map((path, i) => (
            <path
              key={i}
              d={path}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Current Drawing */}
          {currentPath && (
            <path
              d={currentPath}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="5,5"
            />
          )}

          {/* Selection Marquee */}
          {isSelecting && selectionRect && (
            <rect
              x={Math.min(selectionRect.x1, selectionRect.x2)}
              y={Math.min(selectionRect.y1, selectionRect.y2)}
              width={Math.abs(selectionRect.x2 - selectionRect.x1)}
              height={Math.abs(selectionRect.y2 - selectionRect.y1)}
              fill="rgba(59, 130, 246, 0.1)"
              stroke="#3b82f6"
              strokeWidth="1"
              rx="2"
            />
          )}
        </svg>

        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F6F4ED]/80 backdrop-blur-sm z-50 rounded-xl m-4 border border-zinc-200">
            <video className="w-82 h-82 mb-[-80px]" src="/bg/video-bg.webm" autoPlay loop muted />
            <h3 className="text-zinc-700 font-semibold text-lg">AI is Architecting...</h3>
            <p className="text-zinc-500 text-sm">The canvas is paused to ensure stability while generating.</p>
          </div>
        ) : (
          fileList.map((file) => (
            <CodeNode
              key={file.name}
              file={file}
              activeFile={activeFile}
              tool={tool}
              zoom={zoom}
              isSelected={selectedFiles.includes(file.name)}
              updateFilePosition={updateFilePosition}
              moveSelectedFiles={moveSelectedFiles}
              setActiveFile={setActiveFile}
              setSelectedFiles={setSelectedFiles}
              toggleFileSelection={toggleFileSelection}
            />
          ))
        )}
      </div>
      <Dialog open={!!activeFile} onOpenChange={(open) => !open && setActiveFile(null)}>
        <DialogContent className="min-w-3xl max-h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-4 border-b">
            <DialogTitle>
              {activeFile} {activeDiffMode && <span className="text-zinc-400 ml-2 font-normal text-sm">(Diff View)</span>}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto p-4">
            <div className={activeDiffMode ? 'flex gap-4 min-h-full' : ''}>
              {activeFile && activeDiffMode && files[activeFile]?.originalContent !== undefined ? (
                <>
                  <div className="flex-1 overflow-auto border-r border-red-200 bg-red-50/10">
                    <div className="text-xs font-semibold text-red-600 bg-red-50 p-2 border-b border-red-100">Original</div>
                    <SyntaxHighlighter
                      language={files[activeFile]?.language || 'javascript'}
                      style={oneLight}
                      customStyle={{ margin: 0, background: 'transparent' }}
                    >
                      {files[activeFile]?.originalContent || ""}
                    </SyntaxHighlighter>
                  </div>
                  <div className="flex-1 overflow-auto bg-green-50/10">
                    <div className="text-xs font-semibold text-green-600 bg-green-50 p-2 border-b border-green-100">Updates</div>
                    <SyntaxHighlighter
                      language={files[activeFile]?.language || 'javascript'}
                      style={oneLight}
                      customStyle={{ margin: 0, background: 'transparent' }}
                    >
                      {files[activeFile]?.content || ""}
                    </SyntaxHighlighter>
                  </div>
                </>
              ) : (
                activeFile && (
                  <SyntaxHighlighter
                    language={files[activeFile]?.language || 'javascript'}
                    style={oneLight}
                    customStyle={{ margin: 0 }}
                  >
                    {files[activeFile]?.content || ""}
                  </SyntaxHighlighter>
                )
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Toolbar */}
      <div className={styles.toolbar}>
        <button
          className={`${styles.toolButton} ${tool === 'select' ? styles.activeTool : ''}`}
          onClick={() => setTool('select')}
        >
          <MousePointer2 size={18} />
        </button>
        <button
          className={`${styles.toolButton} ${tool === 'hand' ? styles.activeTool : ''}`}
          onClick={() => setTool('hand')}
        >
          <Hand size={18} />
        </button>
        <button
          className={`${styles.toolButton} ${tool === 'pencil' ? styles.activeTool : ''}`}
          onClick={() => setTool('pencil')}
        >
          <Pencil size={18} />
        </button>
        <button
          className={styles.toolButton}
          onClick={handleFlow}
          title="Flow Overview"
        >
          <GitBranch size={18} />
        </button>
        <div className={styles.toolbarDivider} />
        <div className={styles.toolbarStatus}>
          {fileOrder.length} Files | {Math.round(zoom * 100)}% | Hex: #000
        </div>
      </div>
    </div>
  );
}
