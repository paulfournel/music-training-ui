import React, { useEffect, useRef } from 'react';
import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental } from 'vexflow';
import './MusicNotationVex.css';

interface MusicNotationVexProps {
  type: 'interval' | 'chord';
  name: string;
  size?: 'small' | 'medium' | 'large';
}

const MusicNotationVex: React.FC<MusicNotationVexProps> = ({
  type,
  name,
  size = 'small'
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  // Map interval names to semitone distances from C
  const getIntervalSemitones = (interval: string): number => {
    const intervalMap: { [key: string]: number } = {
      // Simple intervals
      'Perfect Unison': 0,
      'Minor 2nd': 1,
      'Major 2nd': 2,
      'Minor 3rd': 3,
      'Major 3rd': 4,
      'Perfect 4th': 5,
      'Tritone': 6,
      'Perfect 5th': 7,
      'Minor 6th': 8,
      'Major 6th': 9,
      'Minor 7th': 10,
      'Major 7th': 11,
      'Perfect Octave': 12,
      // Compound intervals
      'Minor 9th': 13,
      'Major 9th': 14,
      'Minor 10th': 15,
      'Major 10th': 16,
      'Perfect 11th': 17,
      'Augmented 11th': 18,
      'Perfect 12th': 19,
      'Minor 13th': 20,
      'Major 13th': 21,
      'Minor 14th': 22,
      'Major 14th': 23,
      'Perfect 15th': 24,
      // Alternative names
      'Augmented 4th': 6,
      'Diminished 5th': 6,
    };

    return intervalMap[interval] || 0;
  };

  // Map chord names to chord tones (semitones from C)
  const getChordTones = (chord: string): number[] => {
    const chordMap: { [key: string]: number[] } = {
      // Triads
      'Major': [0, 4, 7],
      'Minor': [0, 3, 7],
      'Diminished': [0, 3, 6],
      'Augmented': [0, 4, 8],

      // Seventh chords
      'Major 7th': [0, 4, 7, 11],
      'Minor 7th': [0, 3, 7, 10],
      'Dominant 7th': [0, 4, 7, 10],
      'Minor 7b5': [0, 3, 6, 10],
      'Diminished 7th': [0, 3, 6, 9],

      // Extended chords
      'Major 9th': [0, 4, 7, 11, 14],
      'Minor 9th': [0, 3, 7, 10, 14],
      'Dominant 9th': [0, 4, 7, 10, 14],

      // Alternative names
      'Major Seventh': [0, 4, 7, 11],
      'Minor Seventh': [0, 3, 7, 10],
      'Dominant Seventh': [0, 4, 7, 10],
      'Half-Diminished': [0, 3, 6, 10],
      'Fully Diminished': [0, 3, 6, 9],
    };

    return chordMap[chord] || [0, 4, 7]; // Default to major triad
  };

  // Convert semitones to VexFlow note format
  const getVexFlowNote = (semitones: number): { note: string; octave: number; accidental?: string } => {
    const notes = [
      { note: 'c', octave: 4, accidental: undefined },    // 0
      { note: 'd', octave: 4, accidental: 'b' },          // 1 - Db
      { note: 'd', octave: 4, accidental: undefined },    // 2
      { note: 'e', octave: 4, accidental: 'b' },          // 3 - Eb
      { note: 'e', octave: 4, accidental: undefined },    // 4
      { note: 'f', octave: 4, accidental: undefined },    // 5
      { note: 'g', octave: 4, accidental: 'b' },          // 6 - Gb
      { note: 'g', octave: 4, accidental: undefined },    // 7
      { note: 'a', octave: 4, accidental: 'b' },          // 8 - Ab
      { note: 'a', octave: 4, accidental: undefined },    // 9
      { note: 'b', octave: 4, accidental: 'b' },          // 10 - Bb
      { note: 'b', octave: 4, accidental: undefined },    // 11
    ];

    const octaves = Math.floor(semitones / 12);
    const semitoneInOctave = semitones % 12;
    const baseNote = notes[semitoneInOctave];

    return {
      ...baseNote,
      octave: baseNote.octave + octaves
    };
  };

  useEffect(() => {
    if (!svgRef.current) return;

    // Clear previous content
    svgRef.current.innerHTML = '';

    const width = size === 'small' ? 200 : size === 'medium' ? 250 : 300;
    const height = size === 'small' ? 140 : size === 'medium' ? 170 : 200;

    // Create VexFlow renderer
    const renderer = new Renderer(svgRef.current as any, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const context = renderer.getContext();

    // Create a stave
    const stave = new Stave(10, 20, width - 20);
    stave.addClef('treble');
    stave.setContext(context).draw();

    try {
      let notes: StaveNote[] = [];

      if (type === 'interval') {
        // Get interval notes
        const semitones = getIntervalSemitones(name);
        const rootNote = getVexFlowNote(0); // C
        const targetNote = getVexFlowNote(semitones);

        // Create VexFlow notes following the documentation pattern
        notes = [
          new StaveNote({
            keys: [`${rootNote.note}/${rootNote.octave}`],
            duration: 'q'
          }),
          new StaveNote({
            keys: [`${targetNote.note}/${targetNote.octave}`],
            duration: 'q'
          })
        ];

        // Add accidentals if needed
        if (rootNote.accidental) {
          notes[0].addModifier(new Accidental(rootNote.accidental), 0);
        }
        if (targetNote.accidental) {
          notes[1].addModifier(new Accidental(targetNote.accidental), 0);
        }
      } else if (type === 'chord') {
        // Get chord tones
        const chordTones = getChordTones(name);
        const chordNotes = chordTones.map(semitone => getVexFlowNote(semitone));

        // Create VexFlow notes following the documentation pattern
        notes = chordNotes.map(note => new StaveNote({
          keys: [`${note.note}/${note.octave}`],
          duration: 'q'
        }));

        // Add accidentals if needed
        chordNotes.forEach((note, index) => {
          if (note.accidental) {
            notes[index].addModifier(new Accidental(note.accidental), 0);
          }
        });
      }

      // Use VexFlow defaults - simple and reliable
      if (notes.length > 0) {
        Formatter.FormatAndDraw(context, stave, notes);
      }

    } catch (error) {
      console.error('Error rendering VexFlow notation:', error);
      // Fallback: just draw the stave
    }
  }, [type, name, size]);

  return (
    <div className={`music-notation ${size}`}>
      <svg ref={svgRef} />
    </div>
  );
};

export default MusicNotationVex;