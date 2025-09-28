"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { Book, ManualHighlight } from '@/types';
import { mockBooks } from '@/lib/mock-data';
import { useToast } from "@/hooks/use-toast";

type Word = {
  text: string;
  start: number;
};

type ReaderContextType = {
  books: Book[];
  currentBook: Book | null;
  selectBook: (bookId: string) => void;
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
  addManualHighlight: (selection: Selection) => void;
  highlightColor: string;
  setHighlightColor: (color: string) => void;
};

const ReaderContext = createContext<ReaderContextType | null>(null);

export function ReaderProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [books] = useState<Book[]>(mockBooks);
  const [currentBookId, setCurrentBookId] = useState<string | null>(mockBooks[0]?.id || null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [manualHighlights, setManualHighlights] = useState<ManualHighlight[]>([]);
  const [highlightColor, setHighlightColor] = useState('yellow');

  const currentBook = useMemo(() => books.find(book => book.id === currentBookId) ?? null, [books, currentBookId]);

  const words = useMemo(() => {
    if (!currentBook) return [];
    const wordRegex = /[\w'-]+|[.,!?;]/g;
    let match;
    const result: Word[] = [];
    while ((match = wordRegex.exec(currentBook.content)) !== null) {
      result.push({ text: match[0], start: match.index });
    }
    return result;
  }, [currentBook]);

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setAvailableVoices(voices);
        const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
        setSelectedVoice(defaultVoice);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  const selectBook = (bookId: string) => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentWordIndex(-1);
    setManualHighlights([]);
    setCurrentBookId(bookId);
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

      window.speechSynthesis.cancel(); // Clear any previous utterance
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
      setIsPaused(false);
    }
  }, [currentBook, isPlaying, isPaused, playbackSpeed, selectedVoice, words, toast]);

  const addManualHighlight = useCallback((selection: Selection) => {
    const readerView = document.getElementById('reader-view-content');
    if (!readerView || !currentBook) return;

    const text = selection.toString();
    if (!text) return;

    const range = selection.getRangeAt(0);
    const preSelectionRange = document.createRange();
    preSelectionRange.selectNodeContents(readerView);
    preSelectionRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = preSelectionRange.toString().length;
    const endOffset = startOffset + text.length;

    const newHighlight: ManualHighlight = {
        id: `highlight-${Date.now()}`,
        text,
        startOffset,
        endOffset,
        color: highlightColor,
    };

    setManualHighlights(prev => [...prev, newHighlight]);
    selection.removeAllRanges();
  }, [currentBook, highlightColor]);

  const value: ReaderContextType = {
    books,
    currentBook,
    selectBook,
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
