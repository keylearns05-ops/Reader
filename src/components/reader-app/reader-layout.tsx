"use client";

import React, { useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

import { LibraryPanel } from './library-panel';
import { ReaderWorkspace } from './reader-workspace';
import { ToolsPanel } from './tools-panel';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function ReaderLayout() {
  const [isLibraryOpen, setIsLibraryOpen] = useState(true);
  const [isToolsOpen, setIsToolsOpen] = useState(true);

  return (
    <TooltipProvider>
      <div className="flex h-screen bg-background text-foreground">
        {/* Library Panel */}
        <div className={cn("transition-all duration-300 ease-in-out", isLibraryOpen ? 'w-64' : 'w-0')}>
          <LibraryPanel />
        </div>

        {/* Main Content */}
        <div className="flex flex-1 flex-col relative border-x">
          <header className="flex items-center justify-between p-2 border-b h-14">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setIsLibraryOpen(!isLibraryOpen)}>
                  <ChevronsRight className={cn("h-5 w-5 transition-transform", isLibraryOpen && "rotate-180")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{isLibraryOpen ? 'Collapse Library' : 'Expand Library'}</p>
              </TooltipContent>
            </Tooltip>
            
            <h1 className="text-lg font-bold font-headline">Synapse Reader</h1>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setIsToolsOpen(!isToolsOpen)}>
                  <ChevronsLeft className={cn("h-5 w-5 transition-transform", isToolsOpen && "rotate-180")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{isToolsOpen ? 'Collapse Tools' : 'Expand Tools'}</p>
              </TooltipContent>
            </Tooltip>
          </header>
          <ReaderWorkspace />
        </div>

        {/* Tools Panel */}
        <div className={cn("transition-all duration-300 ease-in-out", isToolsOpen ? 'w-72' : 'w-0')}>
          <ToolsPanel />
        </div>
      </div>
    </TooltipProvider>
  );
}
