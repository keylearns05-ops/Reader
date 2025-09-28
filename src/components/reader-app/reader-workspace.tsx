"use client";

import React, { useMemo } from 'react';
import { useReader } from '@/contexts/reader-context';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from '../ui/button';
import { Languages, Loader2 } from 'lucide-react';

const HIGHLIGHT_COLORS = ['yellow', 'pink', 'green', 'blue'];

export function ReaderWorkspace() {
  const { 
    currentBook, 
    words, 
    currentWordIndex, 
    manualHighlights, 
    handleSelection,
    selectedText,
    popoverOpen,
    setPopoverOpen,
    popoverTarget,
    getDefinition,
    isDefining,
    addManualHighlight,
    isSingleWordSelected,
  } = useReader();

  const handleMouseUp = (event: React.MouseEvent) => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      handleSelection(selection);
    } else {
      if (popoverOpen) {
        handleSelection(null);
      }
    }
  };

  const wordSpans = useMemo(() => {
    return words.map((word, index) => {
        let highlightStyle = {};
        const applicableHighlight = manualHighlights.find(hl => 
            word.start < hl.endOffset && word.end > hl.startOffset
        );
        if (applicableHighlight) {
            highlightStyle = { backgroundColor: `${applicableHighlight.color}40` }; // Add opacity
        }

        return (
            <span
                key={index}
                data-start={word.start}
                data-end={word.end}
                className={cn(
                    'transition-colors duration-200',
                    index === currentWordIndex ? 'bg-primary/30 rounded' : ''
                )}
                style={applicableHighlight ? { backgroundColor: `hsla(var(--accent-hsl), 0.4)` } : {}}
            >
                {word.text}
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
      <div className="relative">
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <div 
              id="popover-anchor" 
              style={{
                position: 'absolute',
                top: popoverTarget?.top,
                left: popoverTarget?.left,
                width: popoverTarget?.width,
                height: popoverTarget?.height,
              }}
            />
          </PopoverTrigger>
          <div className="p-8 lg:p-12" onMouseUp={handleMouseUp}>
            <h2 className="text-3xl font-bold font-headline mb-2">{currentBook.title}</h2>
            <p className="text-lg text-muted-foreground mb-8">{currentBook.author}</p>
            <div id="reader-view-content" className="text-lg leading-relaxed selection:bg-primary/50" style={{ whiteSpace: 'pre-wrap' }}>
              {wordSpans}
            </div>
          </div>
          <PopoverContent className="w-auto p-1 flex items-center gap-1">
            {HIGHLIGHT_COLORS.map(color => (
              <Button
                key={color}
                size="icon"
                variant="ghost"
                className={cn(
                  `hover:bg-${color}-400/50 w-7 h-7 rounded-full`
                )}
                style={{ backgroundColor: `${color}80`}}
                onClick={() => addManualHighlight(color)}
              />
            ))}
            {isSingleWordSelected && (
              <Button onClick={getDefinition} disabled={!selectedText || isDefining} size="sm" variant="ghost">
                {isDefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Languages className="mr-2 h-4 w-4" />}
                Define
              </Button>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </ScrollArea>
  );
}
