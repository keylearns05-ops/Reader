"use client";

import { useReader } from '@/contexts/reader-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, FileUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LibraryPanel() {
  const { books, currentBook, selectBook } = useReader();

  return (
    <Card className="flex flex-col h-full rounded-none border-0 border-r overflow-hidden">
      <CardHeader className="flex-shrink-0">
        <CardTitle className="flex items-center gap-2 font-headline">
          <BookOpen className="h-6 w-6" />
          My Library
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow overflow-y-auto p-2">
        <div className="space-y-2">
          {books.map((book) => (
            <Button
              key={book.id}
              variant={currentBook?.id === book.id ? 'secondary' : 'ghost'}
              className="w-full justify-start text-left h-auto py-2"
              onClick={() => selectBook(book.id)}
            >
              <div className="flex flex-col items-start">
                <span className="font-semibold">{book.title}</span>
                <span className="text-sm text-muted-foreground">{book.author}</span>
                <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full mt-1",
                    book.format === 'EPUB' && 'bg-blue-100 text-blue-800',
                    book.format === 'PDF' && 'bg-red-100 text-red-800',
                    book.format === 'MOBI' && 'bg-green-100 text-green-800',
                    book.format === 'TXT' && 'bg-gray-100 text-gray-800'
                )}>
                  {book.format}
                </span>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
      <div className="p-4 border-t flex-shrink-0">
        <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
          <FileUp className="mr-2 h-4 w-4" /> Import File
        </Button>
      </div>
    </Card>
  );
}
