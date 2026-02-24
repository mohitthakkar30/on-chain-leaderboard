import { useState, useEffect, useRef } from 'react';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*';

export const useTextScramble = (finalText: string, duration = 800, enabled = true) => {
  const [displayText, setDisplayText] = useState(finalText);
  const hasScrambled = useRef(false);

  useEffect(() => {
    if (!enabled || hasScrambled.current) {
      setDisplayText(finalText);
      return;
    }

    hasScrambled.current = true;
    const totalFrames = duration / 16; // 60fps
    let frame = 0;

    const interval = setInterval(() => {
      const progress = frame / totalFrames;

      if (progress >= 1) {
        setDisplayText(finalText);
        clearInterval(interval);
        return;
      }

      // Gradually reveal correct characters
      const revealedChars = Math.floor(finalText.length * progress);
      const scrambledPart = finalText
        .slice(revealedChars)
        .split('')
        .map(() => CHARS[Math.floor(Math.random() * CHARS.length)])
        .join('');

      setDisplayText(finalText.slice(0, revealedChars) + scrambledPart);
      frame++;
    }, 16);

    return () => clearInterval(interval);
  }, [finalText, duration, enabled]);

  return displayText;
};
