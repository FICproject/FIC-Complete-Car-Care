import React, { useState, useEffect } from 'react';

const HERO_PHRASES = [
  'All in One Place.',
  'Complete Car Solutions.',
  'Trusted Car Services.',
  'Expert Vehicle Care.',
  'Everything Your Car Needs.',
];

export default function SlidingHeroPhrase() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mediaQuery?.matches) return undefined;

    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % HERO_PHRASES.length);
    }, 2500);

    return () => clearInterval(timer);
  }, []);

  return (
    <span className="inline-block relative overflow-hidden align-bottom pb-2 -mb-2">
      <span
        key={index}
        className="inline-block text-[#E5091B] animate-hero-slide-up motion-reduce:animate-none"
      >
        {HERO_PHRASES[index]}
      </span>
    </span>
  );
}
