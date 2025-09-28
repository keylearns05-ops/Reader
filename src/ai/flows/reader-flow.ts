'use server';
/**
 * @fileOverview AI flows for the Synapse Reader application.
 *
 * - summarizeText - Summarizes a given block of text.
 * - defineWord - Provides a definition for a given word.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Schema for Summarization
const SummarizeInputSchema = z.object({
  text: z.string().describe('The text to be summarized.'),
});
export type SummarizeInput = z.infer<typeof SummarizeInputSchema>;

const SummarizeOutputSchema = z.object({
  summary: z.string().describe('The concise summary of the provided text.'),
});
export type SummarizeOutput = z.infer<typeof SummarizeOutputSchema>;

// Schema for Definition
const DefineInputSchema = z.object({
  word: z.string().describe('The word to be defined.'),
});
export type DefineInput = z.infer<typeof DefineInputSchema>;

const DefineOutputSchema = z.object({
  word: z.string().describe('The word that was defined.'),
  definition: z.string().describe('The definition of the word.'),
});
export type DefineOutput = z.infer<typeof DefineOutputSchema>;


// Exported wrapper for summarizeTextFlow
export async function summarizeText(input: SummarizeInput): Promise<SummarizeOutput> {
  return summarizeTextFlow(input);
}

// Exported wrapper for defineWordFlow
export async function defineWord(input: DefineInput): Promise<DefineOutput> {
  return defineWordFlow(input);
}


// Prompt for Summarization
const summarizePrompt = ai.definePrompt({
  name: 'summarizePrompt',
  input: { schema: SummarizeInputSchema },
  output: { schema: SummarizeOutputSchema },
  prompt: `You are an expert at summarizing long texts. Create a concise and easy-to-read summary of the following content.

Text to summarize:
{{{text}}}
`,
});

// Prompt for Definition
const definePrompt = ai.definePrompt({
  name: 'definePrompt',
  input: { schema: DefineInputSchema },
  output: { schema: DefineOutputSchema },
  prompt: `You are a helpful dictionary. Provide a clear and concise definition for the following word.

Word: {{{word}}}
`,
});

// Flow for Summarization
const summarizeTextFlow = ai.defineFlow(
  {
    name: 'summarizeTextFlow',
    inputSchema: SummarizeInputSchema,
    outputSchema: SummarizeOutputSchema,
  },
  async (input) => {
    const { output } = await summarizePrompt(input);
    return output!;
  }
);

// Flow for Definition
const defineWordFlow = ai.defineFlow(
  {
    name: 'defineWordFlow',
    inputSchema: DefineInputSchema,
    outputSchema: DefineOutputSchema,
  },
  async (input) => {
    const { output } = await definePrompt(input);
    return output!;
  }
);

    