"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import ePub from 'epubjs';
import type { Book, ManualHighlight, Word, Definition } from '@/types';
import { mockBooks } from '@/lib/mock-data';
import { useToast } from "@/hooks/use-toast";
import { summarizeText, defineWord } from '@/ai/flows/reader-flow';

type ReaderContextType = {
  books: Book[];
  currentBook: Book | null;
  selectBook: (bookId: string) => void;
  importBook: (file: File) => void;
  // TTS State
  isPlaying: boolean;
  isPaused: boolean;
  playbackSpeed: number;
  selectedVoice: SpeechSynthesisVoice | null;
  availableVoices: SpeechSynthesisVoice[];
  // TTS Handlers
  handlePlayPause: () => void;
  setPlaybackSpeed: (speed: number) => void;
  setSelectedVoice: (voice: SpeechSynthesisVoice) => void;
  // Highlighting State
  currentWordIndex: number;
  words: Word[];
  manualHighlights: ManualHighlight[];
  addManualHighlight: (color: string) => void;
  highlightColor: string;
  setHighlightColor: (color: string) => void;
  // AI Features
  summary: string;
  isSummarizing: boolean;
  getSummary: () => void;
  definition: Definition | null;
  isDefining: boolean;
  getDefinition: () => void;
  // Selection
  selectedText: string;
  handleSelection: (selection: Selection | null) => void;
  popoverOpen: boolean;
  setPopoverOpen: React.Dispatch<React.SetStateAction<boolean>>;
  popoverTarget: DOMRect | null;
  isSingleWordSelected: boolean;
  isClient: boolean;
};

const ReaderContext = createContext<ReaderContextType | null>(null);

export function ReaderProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [currentBookId, setCurrentBookId] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [manualHighlights, setManualHighlights] = useState<ManualHighlight[]>([]);
  const [highlightColor, setHighlightColor] = useState('yellow');

  // AI State
  const [summary, setSummary] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [definition, setDefinition] = useState<Definition | null>(null);
  const [isDefining, setIsDefining] = useState(false);

  // Selection state
  const [selectedText, setSelectedText] = useState('');
  const [isSingleWordSelected, setIsSingleWordSelected] = useState(false);
  const [currentSelection, setCurrentSelection] = useState<Selection | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverTarget, setPopoverTarget] = useState<DOMRect | null>(null);


  const currentBook = useMemo(() => {
    if (!currentBookId) return null;
    return books.find(book => book.id === currentBookId) ?? null;
  }, [books, currentBookId]);

  const words = useMemo(() => {
    if (!currentBook) return [];
    // This regex now also captures the trailing space to handle spacing correctly
    const wordRegex = /[\w'-]+(?:[.,!?;]\s*|\s+)/g;
    let match;
    const result: Word[] = [];
    let lastIndex = 0;
    while ((match = wordRegex.exec(currentBook.content)) !== null) {
      // Add any non-word content (like multiple spaces or newlines) as a separate chunk
      if (match.index > lastIndex) {
        const text = currentBook.content.substring(lastIndex, match.index);
        result.push({ text: text, start: lastIndex, end: match.index });
      }
      const text = match[0];
      const start = match.index;
      const end = start + text.length;
      result.push({ text, start, end });
      lastIndex = end;
    }
    // Add any remaining text at the end
    if (lastIndex < currentBook.content.length) {
        const text = currentBook.content.substring(lastIndex);
        result.push({text, start: lastIndex, end: currentBook.content.length});
    }
    return result;
  }, [currentBook]);


  useEffect(() => {
    // This effect runs only on the client, after hydration
    setIsClient(true);
    setBooks(mockBooks);
    
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setAvailableVoices(voices);
        const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
        setSelectedVoice(defaultVoice);
      }
    };

    if (typeof window !== 'undefined' && window.speechSynthesis) {
        // onvoiceschanged is deprecated but necessary for some browsers
        window.speechSynthesis.onvoiceschanged = loadVoices;
        // The 'voiceschanged' event is the standard way
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
        loadVoices(); // Initial call in case voices are already loaded
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
        window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
        window.speechSynthesis.cancel();
      }
    }
  }, []);

  useEffect(() => {
    if (isClient && books.length > 0 && !currentBookId) {
      setCurrentBookId(books[0].id);
    }
  }, [isClient, books, currentBookId]);
  
  const resetStateForNewBook = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentWordIndex(-1);
    setManualHighlights([]);
    setSummary('');
    setDefinition(null);
    setSelectedText('');
    setPopoverOpen(false);
  };

  const selectBook = (bookId: string) => {
    if (currentBookId !== bookId) {
      resetStateForNewBook();
      setCurrentBookId(bookId);
    }
  };
  
  const importBook = (file: File) => {
    const fileType = file.name.split('.').pop()?.toLowerCase();

    const reader = new FileReader();

    if (fileType === 'txt') {
        reader.onload = (e) => {
            const content = e.target?.result as string;
            if (content) {
                const newBook: Book = {
                    id: `book-${Date.now()}`,
                    title: file.name.replace('.txt', ''),
                    author: 'Unknown',
                    format: 'TXT',
                    content,
                };
                setBooks(prev => [newBook, ...prev]);
                selectBook(newBook.id);
                toast({ title: 'Import Successful', description: `"${newBook.title}" has been added to your library.`});
            }
        };
        reader.onerror = () => {
            toast({ title: 'File Read Error', description: 'There was an error reading the file.', variant: 'destructive' });
        };
        reader.readAsText(file);
    } else if (fileType === 'epub') {
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result;
        if (arrayBuffer) {
          try {
            const book = ePub(arrayBuffer as ArrayBuffer);
            const metadata = await book.loaded.metadata;
            const spine = await book.loaded.spine;
            
            const sectionPromises = spine.items.map(async (item: any) => {
                const section = book.section(item.href);
                await section.load(); // Ensure section is loaded
                const doc = section.document;
                const body = doc.querySelector('body');
                if (body) {
                  const content: string[] = [];
                  body.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach(el => {
                    if (el.textContent) {
                      content.push(el.textContent);
                    }
                  });
                  return content.join('\n\n');
                }
                return '';
            });

            const fullContentArrays = await Promise.all(sectionPromises);
            const fullContent = fullContentArrays.join('\n\n').trim();
            
            const newBook: Book = {
              id: `book-${Date.now()}`,
              title: metadata.title || file.name.replace('.epub', ''),
              author: metadata.creator || 'Unknown',
              format: 'EPUB',
              content: fullContent,
            };

            setBooks(prev => [newBook, ...prev]);
            selectBook(newBook.id);
            toast({ title: 'Import Successful', description: `"${newBook.title}" has been added to your library.` });
          } catch (error) {
            console.error('EPUB parsing error:', error);
            toast({ title: 'EPUB Parse Error', description: 'Could not parse the EPUB file. It might be corrupted or in an unsupported format.', variant: 'destructive' });
          }
        }
      };
      reader.onerror = () => {
        toast({ title: 'File Read Error', description: 'There was an error reading the file.', variant: 'destructive' });
      };
      reader.readAsArrayBuffer(file);
    } else if (['pdf', 'mobi'].includes(fileType || '')) {
        toast({
            title: 'Format Not Yet Supported',
            description: `Support for .${fileType} files is coming soon!`,
            variant: 'default',
        });
    } else {
        toast({ title: 'Unsupported File Type', description: 'Please import a supported file format (.txt, .epub, .pdf, .mobi).', variant: 'destructive' });
    }
  };

  const handlePlayPause = useCallback(() => {
    if (!currentBook) {
        toast({
            title: "No Book Selected",
            description: "Please select a book from the library to start reading.",
            variant: "destructive",
        });
        return;
    };
    if (isPlaying) {
      if(isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
    } else {
      const utterance = new SpeechSynthesisUtterance(currentBook.content);
      if (selectedVoice) utterance.voice = selectedVoice;
      utterance.rate = playbackSpeed;

      utterance.onboundary = (event) => {
        if (event.name === 'word') {
          const word = words.findIndex(w => w.start >= event.charIndex);
          if (word !== -1) {
            setCurrentWordIndex(word);
          }
        }
      };
      
      utterance.onend = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentWordIndex(-1);
      };

      utterance.onerror = (event) => {
        console.error('SpeechSynthesisUtterance.onerror', event);
        toast({
            title: "TTS Error",
            description: "An error occurred during text-to-speech playback.",
            variant: "destructive",
        });
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentWordIndex(-1);
      }

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
      setIsPaused(false);
    }
  }, [currentBook, isPlaying, isPaused, playbackSpeed, selectedVoice, words, toast]);

  const addManualHighlight = useCallback((color: string) => {
    if (!currentBook || !currentSelection) return;

    const range = currentSelection.getRangeAt(0);
    const container = document.getElementById('reader-view-content');
    if (!container) return;

    const allSpans = Array.from(container.querySelectorAll('span[data-start]'));

    let startCharOffset = -1;
    const startNode = range.startContainer;
    
    for(const span of allSpans) {
        if(span.contains(startNode)){
            const spanStart = parseInt(span.getAttribute('data-start')!, 10);
            
            let offsetWithinSpan = 0;
            const treeWalker = document.createTreeWalker(span, Node.TEXT_NODE);
            while (treeWalker.nextNode()) {
                if (treeWalker.currentNode === startNode) {
                    offsetWithinSpan += range.startOffset;
                    break;
                }
                offsetWithinSpan += treeWalker.currentNode.textContent?.length || 0;
            }
            
            startCharOffset = spanStart + offsetWithinSpan;
            break;
        }
    }
    
    if (startCharOffset === -1 && range.startContainer.nodeType === Node.TEXT_NODE && container.contains(range.startContainer)) {
      // Fallback for selection starting in a text node not inside a word span (e.g. whitespace)
      const precedingSpans = allSpans.filter(s => 
          (s.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
      const lastPrecedingSpan = precedingSpans[precedingSpans.length - 1];
      if (lastPrecedingSpan) {
        startCharOffset = parseInt(lastPrecedingSpan.getAttribute('data-end')!, 10) + range.startOffset;
      } else if (allSpans.length > 0) {
        startCharOffset = range.startOffset;
      }
    }


    let endCharOffset = -1;
    const endNode = range.endContainer;
    for(const span of allSpans) {
        if(span.contains(endNode)){
            const spanStart = parseInt(span.getAttribute('data-start')!, 10);
            
            let offsetWithinSpan = 0;
            const treeWalker = document.createTreeWalker(span, Node.TEXT_NODE);
            while (treeWalker.nextNode()) {
                if (treeWalker.currentNode === endNode) {
                    offsetWithinSpan += range.endOffset;
                    break;
                }
                offsetWithinSpan += treeWalker.currentNode.textContent?.length || 0;
            }
            
            endCharOffset = spanStart + offsetWithinSpan;
            break;
        }
    }

     if (endCharOffset === -1 && range.endContainer.nodeType === Node.TEXT_NODE && container.contains(range.endContainer)) {
      const precedingSpans = allSpans.filter(s => 
          (s.compareDocumentPosition(range.endContainer) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
      const lastPrecedingSpan = precedingSpans[precedingSpans.length - 1];
       if (lastPrecedingSpan) {
        endCharOffset = parseInt(lastPrecedingSpan.getAttribute('data-end')!, 10) + range.endOffset;
       } else if (allSpans.length > 0) {
         endCharOffset = range.endOffset
       }
    }


    if (startCharOffset !== -1 && endCharOffset !== -1 && startCharOffset < endCharOffset) {
        const text = currentBook.content.substring(startCharOffset, endCharOffset);
        
        const newHighlight: ManualHighlight = {
            id: `highlight-${Date.now()}`,
            text: text,
            startOffset: startCharOffset,
            endOffset: endCharOffset,
            color,
        };
        
        setManualHighlights(prev => [...prev.filter(h => h.endOffset <= startCharOffset || h.startOffset >= endCharOffset), newHighlight]);
    }
    
    currentSelection.removeAllRanges();
    setCurrentSelection(null);
    setSelectedText('');
    setPopoverOpen(false);
    setPopoverTarget(null);
  }, [currentBook, currentSelection]);

  const handleSelection = useCallback((selection: Selection | null) => {
    if (selection && selection.toString().trim().length > 0) {
      const text = selection.toString().trim();
      setSelectedText(text);
      setCurrentSelection(selection);

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setPopoverTarget(rect);
      
      setIsSingleWordSelected(text.split(/\s+/).length === 1 && !text.includes(' '));
      setPopoverOpen(true);
      
    } else {
      // Hide popover if selection is cleared
      setSelectedText('');
      setCurrentSelection(null);
      setPopoverOpen(false);
      setPopoverTarget(null);
      setIsSingleWordSelected(false);
    }
  }, []);

  const getSummary = useCallback(async () => {
    if (!currentBook) return;
    setIsSummarizing(true);
    setSummary('');
    try {
      const result = await summarizeText({ text: currentBook.content });
      setSummary(result.summary);
    } catch (error) {
      console.error(error);
      toast({ title: 'Summarization Failed', description: 'Could not generate summary.', variant: 'destructive' });
    } finally {
      setIsSummarizing(false);
    }
  }, [currentBook, toast]);

  const getDefinition = useCallback(async () => {
    if (!selectedText) return;
    setIsDefining(true);
    setDefinition(null);
    try {
      const result = await defineWord({ word: selectedText });
      setDefinition(result);
      setPopoverOpen(false); // Close popover after definition
    } catch (error) {
      console.error(error);
      toast({ title: 'Definition Failed', description: `Could not find a definition for "${selectedText}".`, variant: 'destructive' });
    } finally {
      setIsDefining(false);
    }
  }, [selectedText, toast]);

  const value: ReaderContextType = {
    books,
    currentBook,
    selectBook,
    importBook,
    isPlaying,
    isPaused,
    playbackSpeed,
    selectedVoice,
    availableVoices,
    handlePlayPause,
    setPlaybackSpeed,
    setSelectedVoice,
    currentWordIndex,
    words,
    manualHighlights,
    addManualHighlight,
    highlightColor,
    setHighlightColor,
    summary,
    isSummarizing,
    getSummary,
    definition,
    isDefining,
    getDefinition,
    selectedText,
    handleSelection,
    popoverOpen,
    setPopoverOpen,
    popoverTarget,
    isSingleWordSelected,
    isClient,
  };

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

export function useReader() {
  const context = useContext(ReaderContext);
  if (context === null) {
    throw new Error('useReader must be used within a ReaderProvider');
  }
  return context;
}

    