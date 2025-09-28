"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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
};

const ReaderContext = createContext<ReaderContextType | null>(null);

export function ReaderProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>(mockBooks);
  const [currentBookId, setCurrentBookId] = useState<string | null>(null);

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


  const currentBook = useMemo(() => books.find(book => book.id === currentBookId) ?? null, [books, currentBookId]);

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
    if (mockBooks.length > 0 && currentBookId === null) {
      setCurrentBookId(mockBooks[0].id);
    }
  }, [mockBooks, currentBookId]);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setAvailableVoices(voices);
        const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
        setSelectedVoice(defaultVoice);
      }
    };
    
    // Check if speechSynthesis is available before using it.
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
        window.speechSynthesis.cancel();
      }
    }
  }, []);
  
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
    resetStateForNewBook();
    setCurrentBookId(bookId);
  };
  
  const importBook = (file: File) => {
    if (file.type !== 'text/plain') {
        toast({ title: 'Unsupported File Type', description: 'Please import a .txt file.', variant: 'destructive' });
        return;
    }

    const reader = new FileReader();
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

    const content = currentBook.content;

    let start = 0;
    let end = 0;

    const preSelectionRange = document.createRange();
    preSelectionRange.selectNodeContents(container);
    preSelectionRange.setEnd(range.startContainer, range.startOffset);
    start = preSelectionRange.toString().length;
    end = start + range.toString().length;
    
    // Adjust for newlines, which are not counted in range.toString()
    const textBefore = content.substring(0, start);
    const newlinesBefore = (textBefore.match(/\n/g) || []).length;
    const selectedTextItself = content.substring(start, end);
    const newlinesInSelected = (selectedTextItself.match(/\n/g) || []).length;
    
    start += newlinesBefore;
    end = start + range.toString().length + newlinesInSelected;

    // A better approach using spans if available
    const startNode = range.startContainer.parentElement?.closest('span[data-start]');
    const endNode = range.endContainer.parentElement?.closest('span[data-end]');

    if (startNode && endNode) {
      const startOffset = parseInt(startNode.dataset.start || '0') + range.startOffset;
      const endOffset = parseInt(endNode.dataset.start || '0') + range.endOffset;
        
      const newHighlight: ManualHighlight = {
        id: `highlight-${Date.now()}`,
        text: currentBook.content.substring(startOffset, endOffset),
        startOffset,
        endOffset,
        color,
      };

      setManualHighlights(prev => [...prev, newHighlight]);

    } else { // Fallback to less reliable method
      const newHighlight: ManualHighlight = {
        id: `highlight-${Date.now()}`,
        text: currentBook.content.substring(start, end),
        startOffset: start,
        endOffset: end,
        color,
      };
      setManualHighlights(prev => [...prev, newHighlight]);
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
