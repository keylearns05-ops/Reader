"use client";

import React, { useMemo } from 'react';
import { useReader } from '@/contexts/reader-context';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ReaderWorkspace() {
  const { currentBook, words, currentWordIndex, manualHighlights, addManualHighlight } = useReader();

  const handleMouseUp = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      addManualHighlight(selection);
    }
  };

  const contentWithHighlights = useMemo(() => {
    if (!currentBook) return null;

    let contentIndex = 0;
    const elements: JSX.Element[] = [];
    const allHighlights = [...manualHighlights].sort((a, b) => a.startOffset - b.startOffset);
    
    let highlightIndex = 0;

    while (contentIndex < currentBook.content.length) {
      const nextHighlight = allHighlights[highlightIndex];

      if (nextHighlight && contentIndex >= nextHighlight.startOffset) {
        const text = currentBook.content.substring(nextHighlight.startOffset, nextHighlight.endOffset);
        elements.push(<span key={`hl-${highlightIndex}`} className="bg-accent/30">{text}</span>);
        contentIndex = nextHighlight.endOffset;
        highlightIndex++;
      } else {
        const nextBreak = nextHighlight ? nextHighlight.startOffset : currentBook.content.length;
        const text = currentBook.content.substring(contentIndex, nextBreak);
        elements.push(<span key={`text-${contentIndex}`}>{text}</span>);
        contentIndex = nextBreak;
      }
    }
    return elements;
  }, [currentBook, manualHighlights]);


  const wordSpans = useMemo(() => {
    return words.map((word, index) => {
        let isManuallyHighlighted = false;
        for (const hl of manualHighlights) {
            if (word.start >= hl.startOffset && word.start < hl.endOffset) {
                isManuallyHighlighted = true;
                break;
            }
        }
        return (
            <span
                key={index}
                className={`
                    ${index === currentWordIndex ? 'bg-primary/30 rounded' : ''}
                    ${isManuallyHighlighted ? 'bg-accent/40' : ''}
                `}
            >
                {word.text}{' '}
            </span>
        );
    });
  }, [words, currentWordIndex, manualHighlights]);


  if (!currentBook) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>Select a book from your library to start reading.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-8 lg:p-12" onMouseUp={handleMouseUp}>
        <h2 className="text-3xl font-bold font-headline mb-2">{currentBook.title}</h2>
        <p className="text-lg text-muted-foreground mb-8">{currentBook.author}</p>
        <div id="reader-view-content" className="text-lg leading-relaxed selection:bg-primary/50" style={{ whiteSpace: 'pre-wrap' }}>
          {wordSpans}
        </div>
      </div>
    </ScrollArea>
  );
}
