export type Book = {
  id: string;
  title: string;
  author: string;
  format: 'EPUB' | 'PDF' | 'MOBI' | 'TXT';
  content: string;
};

export type ManualHighlight = {
  id: string;
  text: string;
  startOffset: number;
  endOffset: number;
  color: string;
};

export type Word = {
  text: string;
  start: number;
  end: number;
};

export type Definition = {
    word: string;
    definition: string;
};

    