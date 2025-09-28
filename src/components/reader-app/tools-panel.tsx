"use client";

import React from 'react';
import { useReader } from '@/contexts/reader-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bookmark, Play, Pause, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const HIGHLIGHT_COLORS = ['yellow', 'pink', 'green', 'blue'];

function TTSControls() {
  const {
    isPlaying,
    isPaused,
    handlePlayPause,
    playbackSpeed,
    setPlaybackSpeed,
    availableVoices,
    selectedVoice,
    setSelectedVoice,
  } = useReader();

  return (
    <div className="space-y-4">
      <Button onClick={handlePlayPause} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
        {isPlaying && !isPaused ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
        {isPlaying && !isPaused ? 'Pause' : 'Play'}
      </Button>
      <div className="space-y-2">
        <Label htmlFor="speed-slider">Speed: {playbackSpeed.toFixed(1)}x</Label>
        <Slider
          id="speed-slider"
          min={0.5}
          max={2}
          step={0.1}
          value={[playbackSpeed]}
          onValueChange={(value) => setPlaybackSpeed(value[0])}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="voice-select">Voice</Label>
        <Select
          value={selectedVoice?.name}
          onValueChange={(name) => {
            const voice = availableVoices.find(v => v.name === name);
            if (voice) setSelectedVoice(voice);
          }}
        >
          <SelectTrigger id="voice-select">
            <SelectValue placeholder="Select a voice" />
          </SelectTrigger>
          <SelectContent>
            {availableVoices.map((voice) => (
              <SelectItem key={voice.name} value={voice.name}>
                {voice.name} ({voice.lang})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function HighlightColorSelector() {
  const { highlightColor, setHighlightColor } = useReader();

  return (
    <div className="space-y-2">
      <Label>Highlight Color</Label>
      <div className="flex gap-2">
        {HIGHLIGHT_COLORS.map(color => (
          <Button
            key={color}
            size="icon"
            className={cn(
              `bg-${color}-300 hover:bg-${color}-400 w-8 h-8 rounded-full`,
              highlightColor === color && 'ring-2 ring-primary ring-offset-2'
            )}
            onClick={() => setHighlightColor(color)}
          />
        ))}
      </div>
    </div>
  )
}

function HighlightsList() {
    const { manualHighlights } = useReader();

    if (manualHighlights.length === 0) {
        return <p className="text-sm text-muted-foreground text-center py-4">No highlights yet. Select text to save a highlight.</p>
    }

    return (
        <ScrollArea className="h-64">
            <div className="space-y-3">
                {manualHighlights.map(hl => (
                    <div key={hl.id} className={cn("p-3 rounded-md border text-sm", `bg-${hl.color}-100 border-${hl.color}-200`)}>
                        <p className="italic">"{hl.text}"</p>
                    </div>
                ))}
            </div>
        </ScrollArea>
    )
}

export function ToolsPanel() {
  return (
    <Card className="flex flex-col h-full rounded-none border-0 border-l overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <Settings className="h-6 w-6" />
          Reader Tools
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-4 space-y-6">
        <TTSControls />
        
        <div className="space-y-4 pt-4 border-t">
          <h3 className="flex items-center gap-2 font-semibold">
            <Bookmark className="h-5 w-5" />
            My Highlights
          </h3>
          <HighlightColorSelector />
          <HighlightsList />
        </div>

      </CardContent>
    </Card>
  );
}
