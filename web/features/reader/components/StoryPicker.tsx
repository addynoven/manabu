'use client';

import React from 'react';
import type { Story } from '../models/reader.types';

interface StoryPickerProps {
  stories: Story[];
  selectedId: string | null;
  onSelect: (story: Story) => void;
}

export function StoryPicker({ stories, selectedId, onSelect }: StoryPickerProps) {
  return (
    <ul className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
      {stories.map((story) => (
        <li key={story.id}>
          <button
            type="button"
            onClick={() => onSelect(story)}
            aria-pressed={story.id === selectedId}
            className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${
              story.id === selectedId
                ? 'border-accent-gold bg-accent-gold-subtle text-text-primary'
                : 'border-border-hairline bg-surface-base text-text-secondary hover:bg-surface-elevated'
            }`}
          >
            <span className="block font-semibold">{story.title}</span>
            <span className="block text-xs text-text-muted">N{story.jlpt} · {story.source}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
