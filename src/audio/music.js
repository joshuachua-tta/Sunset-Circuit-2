// ---------------------------------------------------------------- music
// Most songs are generated live by a small step sequencer (recorded songs: see
// SONGS.pineCircuit below). A song is plain data: tempo, key, chords and patterns. To give a
// new track its own music, add an entry to SONGS and set `music: '<id>'` on the
// track (tracks without one fall back to 'synthwave').
//
// Patterns are 16 steps per bar (16th notes); see arrangement() for how the
// sections are laid out. Notes are scale degrees counted
// from the chord's root (0 = root, 2 = third, 4 = fifth, 7 = octave up),
// null is a rest. Drum strings use x for a hit and . for a rest.
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  phrygianDominant: [0, 1, 4, 5, 7, 8, 10],   // the "desert" scale
  lydian: [0, 2, 4, 6, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10]
};
const SONGS = {
  islandSteel: { // Island tracks: sunny calypso groove, steel pans, bouncy bass, offbeat strums
    bpm: 118, root: 62, scale: 'major', chords: [0, 3, 4, 0], chords2: [5, 3, 0, 4], form: 24,   // D G A D / Bm G D A
    kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.xxx.xxx.xxx.xx', soft: true,
    bass: { wave: 'triangle', cutoff: 1400, pattern: [0, null, null, 4, null, null, 7, null, 0, null, null, 4, null, 7, null, 4], octave: -2 },
    arp: { wave: 'triangle', cutoff: 2600, level: 0.04, pattern: [null, null, 2, 4, null, null, 2, 4, null, null, 2, 4, null, null, 2, 4], octave: 0 },
    bell: { steel: true, level: 0.1, pattern: [7, null, 9, null, 7, null, 4, null, null, 2, 4, null, 0, null, null, null], octave: 1,
            pattern2: [4, null, 4, 5, 7, null, 9, null, 7, null, 5, 4, 2, null, 0, null] },
    lead: { steel: true, level: 0.08, pattern: [null, null, 11, null, 9, null, 7, null, 9, null, null, 7, 4, null, null, null],
            pattern2: [7, 9, 11, null, 11, null, 9, 7, null, 9, null, 7, 4, null, 2, null], octave: 1 }
  },
  jungleDrums: { // Jungle: tribal toms and shakers, wooden marimba, breathy flute lead
    bpm: 112, root: 57, scale: 'dorian', chords: [0, 6, 5, 6], chords2: [3, 4, 0, 0], form: 24,   // Am G F#dim-ish G / D E Am Am
    kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', tom: '..x..x....x.x..x', soft: true,
    bass: { wave: 'triangle', cutoff: 900, pattern: [0, null, null, 0, null, null, 4, null, 0, null, 7, null, 4, null, 2, null], octave: -2 },
    pad: { wave: 'sawtooth', cutoff: 700, level: 0.03, gate: 'x.......x.......' },
    bell: { marimba: true, level: 0.12, pattern: [0, null, 4, 7, null, 4, 9, null, 7, null, 4, null, 2, 4, null, null], octave: 1,
            pattern2: [7, null, 9, 7, 4, null, 2, 4, null, 7, null, 4, 2, null, 0, null] },
    lead: { wave: 'triangle', level: 0.06, pattern: [4, null, null, 7, null, null, 9, null, 7, null, null, 4, null, 2, null, null],
            pattern2: [9, null, 11, null, 9, 7, null, 4, null, null, 7, null, 4, null, 2, null], octave: 1 }
  },
  synthwave: {   // Sunset Circuit: warm, gated pads, octave bass, sparkling arp
    bpm: 100, root: 57, scale: 'minor', chords: [0, 5, 2, 6], chords2: [3, 5, 0, 4], form: 20,   // Am F C G / Dm F Am Em
    kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
    bass: { wave: 'sawtooth', cutoff: 500, pattern: [0, null, 7, null, 0, null, 7, null, 0, null, 7, null, 0, null, 7, 0], octave: -2 },
    pad: { wave: 'sawtooth', cutoff: 1400, level: 0.05, gate: 'x.xxx.xxx.xxx.x.' },
    arp: { wave: 'square', cutoff: 2600, level: 0.035, pattern: [0, 2, 4, 7, 4, 2, 0, 2, 4, 7, 9, 7, 4, 2, 4, 7], octave: 1 },
    lead: { wave: 'triangle', level: 0.06, pattern: [7, null, null, 9, null, 7, null, 4, null, null, 6, null, 4, null, 2, null],
            pattern2: [4, null, 7, null, 9, null, 11, null, 9, 7, null, 4, null, 2, 4, null] }
  },
  desertRock: {  // Red Rock Canyon: twangy plucked riff over a driving rock beat
    bpm: 122, root: 52, scale: 'phrygianDominant', chords: [0, 0, 1, 0], chords2: [3, 3, 1, 0], form: 24,   // E E F E / A A F E
    kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
    bass: { wave: 'square', cutoff: 700, pattern: [0, null, 0, 0, null, 0, 2, null, 0, null, 0, 0, 3, null, 2, null], octave: -2 },
    pluck: { wave: 'sawtooth', level: 0.07, pattern: [7, null, 8, 7, null, 4, null, 5, 4, null, 2, null, 1, null, 0, null], octave: 0 },
    lead: { wave: 'sawtooth', level: 0.045, twang: true, pattern: [null, 9, null, 8, 9, null, 11, null, 9, null, 8, null, 7, null, null, null],
            pattern2: [7, null, 8, null, 7, 5, 4, null, 5, null, 4, null, 2, 1, 0, null] }
  },
  darkTechno: {  // Midnight Docks: four on the floor, rolling filtered bass, sparse stabs
    bpm: 128, root: 53, scale: 'minor', chords: [0, 0, 5, 3], chords2: [5, 5, 6, 4], form: 24,   // Fm Fm Db Bb / Db Db Eb C
    kick: 'x...x...x...x...', snare: '....x.......x..x', hat: '..x...x...x...x.', clap: true,
    bass: { wave: 'sawtooth', cutoff: 380, sweep: true, pattern: [null, 0, 0, null, null, 0, 7, null, null, 0, 0, null, null, 0, 3, 0], octave: -2 },
    stab: { wave: 'square', cutoff: 1100, level: 0.04, gate: '...x.......x..x.' },
    lead: { wave: 'square', level: 0.03, pattern: [0, null, null, 0, null, null, 3, null, null, 2, null, null, 0, null, null, null], octave: 1,
            pattern2: [4, null, 3, null, null, 2, null, null, 4, null, 3, null, 2, null, 0, null] }
  },
  chipBells: {   // Frostpeak Pass: bright chiptune arps, triangle bass, glassy bells
    bpm: 140, root: 60, scale: 'lydian', chords: [0, 4, 5, 3], chords2: [5, 3, 0, 4], form: 28,   // C G A F / A F C G
    kick: 'x.......x.......', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.', soft: true,
    bass: { wave: 'triangle', cutoff: 3000, pattern: [0, null, 4, null, 7, null, 4, null, 0, null, 4, null, 7, null, 4, null], octave: -1 },
    arp: { wave: 'square', cutoff: 5000, level: 0.03, pattern: [0, 4, 7, 11, 7, 4, 0, 4, 7, 11, 14, 11, 7, 4, 7, 11], octave: 1, duty: true },
    bell: { level: 0.07, pattern: [14, null, null, null, 11, null, null, null, 9, null, 11, null, 7, null, null, null], octave: 1,
            pattern2: [7, null, 9, null, 11, null, 14, null, null, null, 11, null, 9, null, null, null] },
    lead: { wave: 'square', level: 0.03, duty: true, pattern: [7, null, 9, 11, null, 9, 7, null, 4, null, 7, null, 9, null, null, null],
            pattern2: [11, null, 9, null, 7, null, 9, 11, 14, null, null, 11, 9, null, 7, null], octave: 1 }
  }
};

// Recorded songs: a track can play a music file instead of the sequencer. Each file is the full recording, from its intro to
// its real ending (12-26). The menu radio plays it once, start to end. A race fades it in over the race intro so `chorus` lands
// on GO, then loops loopStart..loopEnd (seconds into the file) and never reaches the ending. `blend` is how many seconds
// before loopEnd fade into the audio just before loopStart, so the jump can't be heard; loopBlend mixes that when a race loads the song.
// `cut: true` marks a file that stops at its loop end, as there is no full recording of it yet: its blend is already in the
// file, and the radio fades it out at loopEnd. `gain` sets a song's level against the synth songs.
// Pine Circuit v2, full WAV. GO at bar 88, race loop from bar 24 to 120.
// The old encode had 27.23 ms of extra lead-in.
const PINE_CIRCUIT = '@song(pine-circuit.ogg)';
// finish-line sting (12-14): the song's last 4 s (two pickup hits into the final hit at +0.4 s, then
// its ring-out), played when you cross the line at the end of a race
const PINE_CIRCUIT_END = '@song(pine-circuit-finish.ogg)';
SONGS.pineCircuit = { title: 'Pine Circuit', file: PINE_CIRCUIT, sting: PINE_CIRCUIT_END, bpm: 174.125, chorus: 121.975171, loopStart: 33.948825, loopEnd: 166.267533, blend: 0.2, gain: 0.3 };
// Upbeat Funky Synthwave (Joshua's song, Sunset Circuit, in place of Sunset Drive, which moved to the radio): steady
// 136.7 BPM, drop on GO; the loop keeps the beat going, blended over 0.1 s (picked by Joshua by ear, 12-25). The title is a placeholder.
SONGS.upbeatFunky = { title: 'Upbeat Funky Synthwave', genre: 'Funky synthwave', bpm: 136.72,
  file: '@song(upbeat-funky.ogg)', sting: '@song(upbeat-funky-finish.ogg)',
  chorus: 15.373, loopStart: 78.3331, loopEnd: 162.5999, blend: 0.1, gain: 0.376 };
// Full Frozen Victory and Winter Cheer recordings restore 22.56 s and 3.10 s before their old race edits.
SONGS.tundraTwinkle = { title: 'Tundra Twinkle', genre: 'Melodic trance', bpm: 138,
  file: '@song(tundra-twinkle.ogg)', sting: '@song(tundra-twinkle-finish.ogg)',
  chorus: 31.56, loopStart: 31.528957, loopEnd: 128.888934, blend: 0.03, gain: 0.27 };
// Jet-Set Holiday (Joshua's song, Frostpeak Pass): evened out to a steady 155 BPM, first drop on GO; the loop goes back to
// the calm part before that drop, blended over 60 ms (picked by Joshua by ear, 12-25).
SONGS.jetSetHoliday = { title: 'Jet-Set Holiday', bpm: 155,
  file: '@song(jet-set-holiday.ogg)', sting: '@song(jet-set-holiday-finish.ogg)',
  chorus: 28.01, loopStart: 15.6228, loopEnd: 164.259, blend: 0.06, gain: 0.437 };
// Dreamy Driving Synthwave (Joshua's song, Lakeside Sprint): steady 150 BPM, full drop on GO; the loop goes back to the calm
// part, which builds up again, blended over 60 ms (picked by Joshua by ear, 12-25). The title is a placeholder.
SONGS.dreamyDriving = { title: 'Dreamy Driving Synthwave', genre: 'Synthwave', bpm: 150,
  file: '@song(dreamy-driving.ogg)', sting: '@song(dreamy-driving-finish.ogg)',
  chorus: 14.611, loopStart: 91.3913, loopEnd: 180.9913, blend: 0.06, gain: 0.318 };
// Breakbeat Rock (Joshua's song, Corkscrew Ridge): steady 142 BPM, full drop on GO; the loop keeps the beat going, joined where
// the chords and bass match, blended over 0.2 s (picked by Joshua by ear, 12-25). The title is a placeholder.
SONGS.breakbeatRock = { title: 'Breakbeat Rock', genre: 'Breakbeat rock', bpm: 142,
  file: '@song(breakbeat-rock.ogg)', sting: '@song(breakbeat-rock-finish.ogg)',
  chorus: 15.385, loopStart: 74.5085, loopEnd: 165.7631, blend: 0.2, gain: 0.562 };
// Kiln Drive (Joshua's song, Kiln Creek): about 150 BPM, full drop on GO; the loop keeps the beat going, joined where the chords
// and bass match, blended over 0.1 s (picked by Joshua by ear, 12-25). The title is a placeholder.
SONGS.kilnDrive = { title: 'Kiln Drive', bpm: 150,
  file: '@song(kiln-drive.ogg)', sting: '@song(kiln-drive-finish.ogg)',
  chorus: 14.06, loopStart: 58.6222, loopEnd: 151.2375, blend: 0.1, gain: 0.27 };
// Serpent Knot (Joshua's song, Serpent Knot): steady 145 BPM, full drop on GO; the loop keeps the beat going, joined where the
// chords and bass match, blended over 0.1 s (picked by Joshua by ear, 12-26). The title is a placeholder.
SONGS.serpentKnot = { title: 'Serpent Knot', bpm: 145,
  file: '@song(serpent-knot.ogg)', sting: '@song(serpent-knot-finish.ogg)',
  chorus: 13.839, loopStart: 86.646, loopEnd: 185.9574, blend: 0.1, gain: 0.31 };
// Cascade Gorge (Joshua's song, Cascade Gorge): steady 155 BPM, full drop on GO; the loop keeps the beat going, joined where the
// chords and bass match; its end rings on over the first 0.5 s of the next part (loop and blend picked by Joshua, 12-26). The title is a placeholder.
SONGS.cascadeGorge = { title: 'Cascade Gorge', bpm: 155,
  file: '@song(cascade-gorge.ogg)', sting: '@song(cascade-gorge-finish.ogg)',
  chorus: 13.56, loopStart: 86.8159, loopEnd: 185.9107, blend: 0.5, gain: 0.353 };
// Veil Falls (Joshua's song, Veil Falls): steady 173 BPM, full drop on GO; the loop hushes for a few seconds, then goes back to
// the middle drop, blended over 60 ms (picked by Joshua by ear, 12-26). The title is a placeholder.
SONGS.veilFalls = { title: 'Veil Falls', bpm: 173,
  file: '@song(veil-falls.ogg)', sting: '@song(veil-falls-finish.ogg)',
  chorus: 22.395, loopStart: 66.7694, loopEnd: 155.5555, blend: 0.06, gain: 0.307 };
// Orchid Basin (Joshua's song, Orchid Basin): about 126.5 BPM, full band on GO; the loop keeps the beat going, joined where the chords
// and bass match; its end rings on over the first 0.5 s of the next part (picked by Joshua by ear, 12-26). The title is a placeholder.
SONGS.orchidBasin = { title: 'Orchid Basin', bpm: 126.5,
  file: '@song(orchid-basin.ogg)', sting: '@song(orchid-basin-finish.ogg)',
  chorus: 14.418, loopStart: 62.4121, loopEnd: 153.4705, blend: 0.5, gain: 0.366 };
// Rainbird Run (Joshua's song, jungle electro house): steady 150 BPM, the first drop lands on GO; the loop thins out for a
// moment, then lands on an earlier drop (picked by Joshua by ear, 12-26). The title is a placeholder.
SONGS.rainbirdRun = { title: 'Rainbird Run', bpm: 150,
  file: '@song(rainbird-run.ogg)', sting: '@song(rainbird-run-finish.ogg)',
  chorus: 13.173, loopStart: 64.3530, loopEnd: 157.1530, blend: 0.06, gain: 0.306 };
// Frozen Divide (Joshua's song): steady 166 BPM, drop on GO; the calm part near the end
// builds up and lands on an early drop, blended over 60 ms (picked by Joshua by ear, 12-26).
SONGS.frozenDivide = { title: 'Frozen Divide', bpm: 166,
  file: '@song(frozen-divide.ogg)', sting: '@song(frozen-divide-finish.ogg)',
  chorus: 12.786, loopStart: 35.8988, loopEnd: 139.9952, blend: 0.06, gain: 0.34 };
SONGS.summitSleigh = { title: 'Summit Sleigh Ride', genre: 'Bubblegum dance', bpm: 160,
  file: '@song(summit-sleigh.ogg)', sting: '@song(summit-sleigh-finish.ogg)',
  chorus: 12.1, loopStart: 12.063243, loopEnd: 157.565243, blend: 0.03, gain: 0.28 };
// Cloudbreak (Joshua's song): steady 174 BPM, first drop on GO; it plays almost to its end, then lands on an earlier
// drop, blended over 60 ms (picked by Joshua by ear, 12-27).
SONGS.cloudbreak = { title: 'Cloudbreak', bpm: 174,
  file: '@song(cloudbreak.ogg)', sting: '@song(cloudbreak-finish.ogg)',
  chorus: 11.369, loopStart: 55.4874, loopEnd: 165.8322, blend: 0.06, gain: 0.275 };
// Desert and City (Joshua's songs): loops and endings picked by Joshua by ear, 12-29.
SONGS.rattlesnakeRails = { title: 'Rattlesnake Rails', genre: 'Chiptune rock', bpm: 147,
  file: '@song(rattlesnake-rails.ogg)', sting: '@song(rattlesnake-rails-finish.ogg)',
  chorus: 21.845, loopStart: 21.8409, loopEnd: 90.4142, blend: 0.06, gain: 0.275 };
SONGS.mirageMile = { title: 'Mirage Mile', genre: 'Psytrance', bpm: 135,
  file: '@song(mirage-mile.ogg)', sting: '@song(mirage-mile-finish.ogg)',
  chorus: 30.638, loopStart: 79.1484, loopEnd: 192.9081, blend: 0.5, gain: 0.355 };
SONGS.meteorBowl = { title: 'Meteor Bowl', genre: 'Electronic rock', bpm: 131.2,
  file: '@song(meteor-bowl.ogg)', sting: '@song(meteor-bowl-finish.ogg)',
  chorus: 16.418, loopStart: 60.8978, loopEnd: 163.0706, blend: 0.06, gain: 0.218 };
SONGS.quarryClimb = { title: 'Quarry Climb', genre: 'Industrial metal', bpm: 169,
  file: '@song(quarry-climb.ogg)', sting: '@song(quarry-climb-finish.ogg)',
  chorus: 12.406, loopStart: 26.1904, loopEnd: 117.0848, blend: 0.5, gain: 0.206 };
SONGS.redRockCanyon = { title: 'Red Rock Canyon', genre: 'Desert rock', bpm: 140,
  file: '@song(red-rock-canyon.ogg)', sting: '@song(red-rock-canyon-finish.ogg)',
  chorus: 36.091, loopStart: 72.0899, loopEnd: 195.5123, blend: 0.06, gain: 0.42 };
SONGS.skywayLoop = { title: 'Skyway Loop', genre: 'Progressive trance', bpm: 132.6,
  file: '@song(skyway-loop.ogg)', sting: '@song(skyway-loop-finish.ogg)',
  chorus: 14.59, loopStart: 14.555, loopEnd: 161.835, blend: 0.05, gain: 0.32 };
SONGS.midnightDocks = { title: 'Midnight Docks', genre: 'Melodic techno', bpm: 150,
  file: '@song(midnight-docks.ogg)', sting: '@song(midnight-docks-finish.ogg)',
  chorus: 14.41, loopStart: 65.5986, loopEnd: 155.1761, blend: 0.06, gain: 0.19 };
SONGS.neonSpiral = { title: 'Neon Spiral', genre: 'Drum and bass', bpm: 175,
  file: '@song(neon-spiral.ogg)', sting: '@song(neon-spiral-finish.ogg)',
  chorus: 16.74, loopStart: 23.0019, loopEnd: 165.6339, blend: 0.5, gain: 0.205 };
SONGS.switchyard = { title: 'Switchyard', genre: 'Electro rock', bpm: 136.8,
  file: '@song(switchyard.ogg)', sting: '@song(switchyard-finish.ogg)',
  chorus: 17.65, loopStart: 17.615, loopEnd: 91.335, blend: 0.05, gain: 0.33 };
SONGS.nightShift = { title: 'Night Shift', genre: 'Hard trance', bpm: 170.6,
  file: '@song(night-shift.ogg)', sting: '@song(night-shift-finish.ogg)',
  chorus: 14.49, loopStart: 14.455, loopEnd: 142.515, blend: 0.05, gain: 0.34 };
// Island (Joshua's songs): loops and endings picked by Joshua by ear, 12-29. Lagoon Loop speeds up from 151 to 157 BPM.
// City of Lights (Breakwater Bay) sped up from 160 to 165 BPM: evened out to 162, bass of its first and last drops matched. The loop is Joshua's: last drop onto the first.
SONGS.coconutCove = { title: 'Coconut Cove', bpm: 117,
  file: '@song(coconut-cove.ogg)', sting: '@song(coconut-cove-finish.ogg)',
  chorus: 17.46, loopStart: 38.4678, loopEnd: 128.7168, blend: 0.5, gain: 0.418 };
SONGS.lagoonLoop = { title: 'Lagoon Loop', bpm: 154,
  file: '@song(lagoon-loop.ogg)', sting: '@song(lagoon-loop-finish.ogg)',
  chorus: 38.38, loopStart: 63.6064, loopEnd: 125.7746, blend: 0.06, gain: 0.456 };
SONGS.mantaRay = { title: 'Manta Ray', bpm: 149,
  file: '@song(manta-ray.ogg)', sting: '@song(manta-ray-finish.ogg)',
  chorus: 13.09, loopStart: 58.7137, loopEnd: 129.6499, blend: 0.5, gain: 0.327 };
SONGS.volcanoRidge = { title: 'Volcano Ridge', bpm: 160,
  file: '@song(volcano-ridge.ogg)', sting: '@song(volcano-ridge-finish.ogg)',
  chorus: 13.89, loopStart: 41.3873, loopEnd: 137.3889, blend: 0.5, gain: 0.284 };
SONGS.cityOfLights = { title: 'City of Lights', bpm: 162,
  file: '@song(city-of-lights.ogg)', sting: '@song(city-of-lights-finish.ogg)',
  chorus: 35.57, loopStart: 35.5558, loopEnd: 142.2091, blend: 0.06, gain: 0.448 };
// Songs without a track, on Sunset Circuit Radio. They can be picked for a race too, so they have a drop, a loop and finish music as well.
// Classy Display (Joshua's song; first made for My Profile, 12-26): about 108 BPM. GO is the drop after the hush; the loop keeps the beat
// going, its end rings on over the first 0.5 s of the next part (loop picked by Joshua by ear).
SONGS.classyDisplay = { title: 'Classy Display', bpm: 108,
  file: '@song(classy-display.ogg)', sting: '@song(classy-display-finish.ogg)',
  chorus: 37.341, loopStart: 62.2535, loopEnd: 115.2942, blend: 0.5, gain: 0.394 };
// Sunset Drive (Joshua's song): once on Sunset Circuit, now a radio song. Its first drop on GO, and the loop Joshua picked by ear (12-25).
SONGS.sunsetDrive = { title: 'Sunset Drive', bpm: 108,
  file: '@song(sunset-drive.ogg)', sting: '@song(sunset-drive-finish.ogg)',
  chorus: 11.093, loopStart: 73.2960, loopEnd: 171.0731, blend: 0.06, gain: 0.34 };
// Chill Tropic (Joshua's song, for Sunset Circuit Radio, 12-26): steady 125 BPM. GO is the drop where the hats come in; the loop goes from
// just before the last hit back to that drop (loop picked by Joshua by ear, 12-26).
SONGS.chillTropic = { title: 'Chill Tropic', bpm: 125,
  file: '@song(chill-tropic.ogg)', sting: '@song(chill-tropic-finish.ogg)',
  chorus: 48.05, loopStart: 48.0299, loopEnd: 124.8129, blend: 0.06, gain: 0.347 };
// The menus play the radio (audio/radio.js), so every song's `title` is on show there.
// Songs are Ogg Opus. Browsers that can't decode it (Safari on iPhones, iPads and Macs) use the bundled decoder
// (assets/ogg-opus-decoder.min.js, MIT). It holds raw binary, so it is stored as base64 and only started when needed.
const OPUS_DECODER = '@asset(ogg-opus-decoder.min.js)';
let opusLib = null;
const loadOpusLib = () => new Promise((done, fail) => {
  const tag = document.createElement('script');
  tag.src = URL.createObjectURL(new Blob([songBytes(OPUS_DECODER)], { type: 'text/javascript;charset=utf-8' }));
  tag.onload = () => done(window['ogg-opus-decoder']); tag.onerror = fail;
  document.head.append(tag);
});
async function decodeOpus(ctx, bytes) {
  const lib = await (opusLib = opusLib || loadOpusLib());
  let out;
  for (const Decoder of [lib.OggOpusDecoderWebWorker, lib.OggOpusDecoder]) {   // in a worker if the browser allows it
    try {
      const d = new Decoder({ forceStereo: true });
      await d.ready;
      out = await d.decodeFile(new Uint8Array(bytes));
      d.free();
      if (out.samplesDecoded) break;
    } catch (e) { out = null; }
  }
  if (!out || !out.samplesDecoded) throw new Error('song not decoded');
  const buf = ctx.createBuffer(2, out.samplesDecoded, out.sampleRate);
  out.channelData.forEach((ch, i) => buf.getChannelData(i).set(ch));
  return buf;
}
// `file` is an @song address: downloaded or taken from this browser's storage first (audio/song-files.js)
async function decodeSong(ctx, file) {
  const bytes = await songJob(file).bytes;
  return ctx.decodeAudioData(bytes.slice(0)).catch(() => decodeOpus(ctx, bytes));      // decoding uses up the copy it gets
}
// Mix the end of a race loop into the audio before its start (equal power, over song.blend seconds). `plain` keeps what
// was there, for loopUndo: a song that goes on in the menus plays through to its real ending.
function loopBlend(song, buf) {
  if (!song.blend) return buf;
  const rate = buf.sampleRate, from = Math.round(song.loopStart * rate), to = Math.round(song.loopEnd * rate), n = Math.round(song.blend * rate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    (buf.plain = buf.plain || []).push(d.slice(to - n, to + 64));
    for (let i = -n; i < 0; i++) { const w = (1 + i / n) * Math.PI / 2; d[to + i] = d[to + i] * Math.cos(w) + d[from + i] * Math.sin(w); }
    for (let i = 0; i < 64; i++) d[to + i] = d[from + i];      // a few samples past the jump, for browsers that resample across it
  }
  return buf;
}
function loopUndo(song, buf) {
  if (buf.plain) buf.plain.forEach((p, ch) => buf.getChannelData(ch).set(p, Math.round(song.loopEnd * buf.sampleRate) - Math.round(song.blend * buf.sampleRate)));
  buf.plain = null;
  return buf;
}
const musicFile = { buf: {}, sting: {}, job: null, src: null, gain: null, id: null, chorusAt: 0 };
// buf[id]: 'loading', the decoded song, or null when it could not be loaded (`again` tries that once more)
function loadSongFile(id, again) {
  const song = SONGS[id];
  if (!song || !song.file) return;
  if (again && musicFile.buf[id] === null) delete musicFile.buf[id];
  if (musicFile.buf[id] !== undefined) return musicFile.pending;
  // Keep only the current recording decoded. A single stereo race can exceed 60 MB.
  musicFile.buf = {};
  musicFile.sting = {};
  const { buf, sting } = musicFile;
  buf[id] = 'loading';
  musicFile.job = songJob(song.file);
  musicFile.pending = decodeSong(audio.ctx, song.file).then(b => { buf[id] = loopBlend(song, b); }, () => { buf[id] = null; });
  if (song.sting) decodeSong(audio.ctx, song.sting).then(b => { sting[id] = b; }, () => {});
  return musicFile.pending;
}
// start a recorded song so its chorus lands at ctx time `at` (fading in until then), or at the chorus now
// (or, with intro, from the start of the file)
function startSongFile(id, at, intro) {
  const song = SONGS[id], buf = musicFile.buf[id];
  if (!buf || buf === 'loading') return;
  const ctx = audio.ctx, src = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime + 0.02;
  const lead = at ? Math.max(0, at - t0) : 0, off = intro ? 0 : Math.max(0, song.chorus - lead);
  src.buffer = buf; src.loop = true; src.loopStart = song.loopStart; src.loopEnd = song.loopEnd;
  if (lead > 0.1) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(song.gain, t0 + lead); }
  else if (intro || music.late) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(song.gain, t0 + (intro ? 0.15 : 1.5)); }
  else g.gain.value = song.gain;
  music.late = false;
  src.connect(g); g.connect(audio.music.dry);
  src.start(t0, off);
  musicFile.src = src; musicFile.gain = g; musicFile.id = id; musicFile.chorusAt = t0 + (song.chorus - off);
  radioPaint();
}
// seconds into the file right now, loops included
function songFileAt() {
  const song = SONGS[musicFile.id], at = song.chorus + audio.ctx.currentTime - musicFile.chorusAt;
  return at < song.loopEnd ? at : song.loopStart + (at - song.loopEnd) % (song.loopEnd - song.loopStart);
}
function stopSongFile(fade) {
  const f = musicFile, t = audio.ctx.currentTime;
  f.gain.gain.cancelScheduledValues(t);
  f.gain.gain.setValueAtTime(f.gain.gain.value, t);
  f.gain.gain.setTargetAtTime(0, t, fade);
  f.src.stop(t + fade * 6);
  f.src = null; f.id = null;
  radioPaint();
}
// The "how to" page before a race (Joshua 12-26): the menu music fades out, and the race is set to the track's own song
// until the player picks another one on the radio.
function musicBeforeRace() {
  radioHush(0.35);
  if (musicFile.src) stopSongFile(0.35);
  playSongFor(TRACK);
  music.menu = music.go = music.intro = music.late = music.completed = false; music.hold = true; music.lead = null;
}
// A song picked on that page or in the pause menu plays right away from its drop. A race that starts after it lines the
// drop up with GO as usual; in a race that is on already, GO leaves the song alone.
function pickSong(id) {
  music.song = id; music.step = 0; music.intro = music.late = false;
  if (state === 'countdown') { music.hold = true; music.lead = { at: 0, paused: true }; }
  else { music.hold = false; music.lead = null; }
  if (state === 'loading') holdForSong();
  else if (audio) loadSongFile(id, true);
  radioDraw();
}
// race start: the song fades in over the grid pan + countdown so the chorus hits on GO (`secs` away)
function musicLeadIn(secs) {
  music.late = music.completed = false;
  music.menu = false; music.hold = true; music.go = music.intro = false; music.restart = true;   // drop any song still playing
  music.lead = audio ? { at: audio.ctx.currentTime + secs } : null;
}
// Only a completed race hands its podium song to the radio.
function menuMusic(earlyExit = false) {
  if (!earlyExit && music.completed && musicFile.src && radio.on) radioTakeOver();
  music.late = music.completed = false;
  music.menu = true; music.hold = false; music.lead = null; music.go = music.intro = false;
  playSongFor(TRACK);                      // a song picked for one race is not kept for the next
  if (earlyExit && radio.on) {
    sunsetQueue = null;
    sunsetCurrent = -1;
    radioPlay(STATIONS[0], Math.floor(Math.random() * RADIO_EXTRAS.length));
  } else radioDraw();
}
// after the finish (Joshua 12-24): the track's song from its beginning, then looping as usual through the podium and rewards.
function musicIntro() {
  if (musicFile.ending) {                  // the finish show was skipped: the ending music makes way for the song
    const { src, g } = musicFile.ending, t = audio.ctx.currentTime;
    musicFile.ending = null;
    g.gain.setTargetAtTime(0, t, 0.08); src.stop(t + 0.5);
  }
  if (!music.hold) return;                 // playing already
  music.hold = false; music.menu = false; music.lead = null; music.go = false; music.intro = true;
  music.step = 0;
  if (audio) music.next = audio.ctx.currentTime + 0.1;
}
// the race is over: the race song fades out; crossing the finish line also plays the song's ending (sting)
function musicFinish(sting) {
  music.completed = sting;
  music.hold = true; music.lead = null; music.go = false;
  if (!audio || !audio.music) return;
  if (musicFile.src) stopSongFile(0.12);
  const song = SONGS[music.song], buf = musicFile.sting[music.song];
  if (!sting || !song || !buf) return;
  const ctx = audio.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf; g.gain.value = song.gain;
  src.connect(g); g.connect(audio.music.dry); src.start(ctx.currentTime + 0.02);
  const ending = musicFile.ending = { src, g };
  src.onended = () => { if (musicFile.ending === ending) musicFile.ending = null; };
}

const music = { song: null, step: 0, next: 0, timer: null, volume: 0.6, menu: true, hold: false, lead: null, go: false, restart: false, intro: false, late: false, completed: false };
{
  const v = parseFloat(store.get('music'));
  if (v >= 0 && v <= 1) music.volume = v;
}
const midiHz = n => 440 * Math.pow(2, (n - 69) / 12);
function noteOf(song, chordDegree, degree, octave) {
  const sc = SCALES[song.scale], d = chordDegree + degree;
  const o = Math.floor(d / sc.length);
  return song.root + sc[((d % sc.length) + sc.length) % sc.length] + 12 * (o + (octave || 0));
}

function startMusicBus() {
  const ctx = audio.ctx;
  const bus = ctx.createGain();
  bus.gain.value = muted ? 0 : music.volume * 0.8;
  // a simple generated room reverb
  const verb = ctx.createConvolver(), len = ctx.sampleRate * 1.6;
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  }
  verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.25;
  bus.connect(audio.master); bus.connect(verb); verb.connect(wet); wet.connect(audio.master);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  // recorded songs skip the room reverb (they are already mixed)
  const dry = ctx.createGain(); dry.gain.value = bus.gain.value; dry.connect(audio.master);
  audio.music = { bus, dry, noise };
}

// one synth note: oscillator -> filter -> envelope -> music bus
function synth(t, freq, len, o) {
  const ctx = audio.ctx, osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  osc.type = o.wave || 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (o.twang) { osc.frequency.setValueAtTime(freq * 0.94, t); osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06); }
  if (o.detune) osc.detune.value = o.detune;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(o.pluck ? (o.cutoff || 3000) : (o.cutoff || 4000), t);
  if (o.pluck) f.frequency.exponentialRampToValueAtTime(Math.max(200, (o.cutoff || 3000) * 0.15), t + len);
  if (o.sweepTo) f.frequency.linearRampToValueAtTime(o.sweepTo, t + len);
  const peak = o.level || 0.05, attack = o.attack || 0.005;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * (o.sustain || 0.3)), t + len * 0.6);
  g.gain.linearRampToValueAtTime(0, t + len);
  osc.connect(f); f.connect(g); g.connect(audio.music.bus);
  osc.start(t); osc.stop(t + len + 0.02);
}
function bell(t, freq, level, steel, marimba) {
  // two sines a non-whole ratio apart ring like glass; the steel pan is
  // brighter and shorter, with near-harmonic overtones; the marimba is short and woody
  const partials = marimba ? [[1, 1, 0.45], [3.93, 0.28, 0.12], [9.2, 0.07, 0.05]]
                 : steel ? [[1, 1, 0.7], [2, 0.55, 0.4], [3.01, 0.28, 0.25], [4.2, 0.12, 0.15]]
                         : [[1, 1, 1.4], [2.76, 0.4, 0.6], [5.4, 0.15, 0.3]];
  for (const [ratio, amp, decay] of partials) {
    const ctx = audio.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(level * amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g); g.connect(audio.music.bus);
    osc.start(t); osc.stop(t + decay + 0.02);
  }
}
function drum(t, kind, soft) {
  const ctx = audio.ctx, g = ctx.createGain(), k = soft ? 0.55 : 1;
  g.connect(audio.music.bus);
  if (kind === 'tom' || kind === 'tomHi') {
    // hand drum: a pitched sine that drops quickly
    const osc = ctx.createOscillator(), f0 = kind === 'tomHi' ? 230 : 160;
    osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.16);
    g.gain.setValueAtTime(0.22 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g); osc.start(t); osc.stop(t + 0.28);
  } else if (kind === 'kick') {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.32 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g); osc.start(t); osc.stop(t + 0.32);
  } else {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = audio.music.noise;
    f.type = kind === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'hat' ? 7000 : kind === 'clap' ? 1500 : 1800;
    const len = kind === 'hat' ? 0.05 : 0.18, lvl = (kind === 'hat' ? 0.05 : 0.14) * k;
    g.gain.setValueAtTime(lvl, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f); f.connect(g); src.start(t); src.stop(t + len + 0.01);
  }
}

// The arrangement: every song runs through the same sections, and `form`
// (20, 24 or 28 bars) stretches them so each loop lasts about 45 to 50 seconds.
//   intro: beat and bass only        A: full band, first chords
//   B: first melody                  break: no drums, second chords
//   A2: band back, second chords     C: second melody, then back to the intro
function arrangement(song) {
  if (song._form) return song._form;
  const extra = (song.form || 20) - 20;              // 0, 4 or 8 more bars
  const sections = [
    ['intro', 2, { kick: 1, hat: 1, bass: 1, pad: 1 }],
    ['A', 4, { kick: 1, snare: 1, hat: 1, bass: 1, pad: 1, arp: 1 }],
    ['B', 4 + (extra >= 8 ? 4 : 0), { kick: 1, snare: 1, hat: 1, bass: 1, pad: 1, arp: 1, lead: 1, bell: 1 }],
    ['break', 2 + (extra >= 4 ? 2 : 0), { pad: 1, arp: 1, bell: 1, sparseBass: 1, second: 1 }],
    ['A2', 4, { kick: 1, snare: 1, hat: 1, bass: 1, pad: 1, arp: 1, second: 1, bell: 1 }],
    ['C', 4 + (extra >= 4 ? 2 : 0), { kick: 1, snare: 1, hat: 1, bass: 1, pad: 1, arp: 1, lead: 2, bell: 2 }]
  ];
  const bars = [];
  for (const [, n, on] of sections) for (let k = 0; k < n; k++) bars.push(Object.assign({ last: k === n - 1 }, on));
  return (song._form = bars);
}

function playStep(song, step, t) {
  const form = arrangement(song);
  const barNo = Math.floor(step / 16) % form.length, on = form[barNo];
  const s = step % 16, sixteenth = 60 / song.bpm / 4;
  const prog = on.second && song.chords2 ? song.chords2 : song.chords;
  const chord = prog[barNo % prog.length];
  const hit = str => str && str[s] === 'x';
  const fill = on.last && s >= 12 && on.snare;          // a little snare roll into each new section
  if (on.kick && hit(song.kick)) drum(t, 'kick', song.soft);
  if ((on.snare && hit(song.snare)) || (fill && (s >= 14 || s % 2 === 0))) drum(t, song.clap ? 'clap' : 'snare', song.soft);
  if (on.hat && hit(song.hat)) drum(t, 'hat', song.soft);
  if (on.hat && hit(song.tom)) drum(t, s % 4 === 2 ? 'tomHi' : 'tom', song.soft);
  const b = song.bass;
  if (b && (on.bass || (on.sparseBass && s === 0)) && b.pattern[s] != null) {
    const sweep = b.sweep ? b.cutoff + 900 * (0.5 + 0.5 * Math.sin(step / 64 * Math.PI)) : b.cutoff;
    synth(t, midiHz(noteOf(song, chord, b.pattern[s], b.octave)), sixteenth * 1.8, { wave: b.wave, cutoff: sweep, level: 0.09, pluck: true, sustain: 0.5 });
  }
  if (song.pad && on.pad && (on.kick ? hit(song.pad.gate) : s === 0)) {
    const long = on.kick ? 0.95 : 15;                   // in the breakdown the pads hold the whole bar
    for (const deg of [0, 2, 4]) for (const det of [-8, 8]) {
      synth(t, midiHz(noteOf(song, chord, deg, 0)), sixteenth * long, { wave: song.pad.wave, cutoff: song.pad.cutoff, level: song.pad.level / 3, detune: det, sustain: 0.8 });
    }
  }
  if (song.stab && (on.pad || on.arp) && hit(song.stab.gate)) {
    for (const deg of [0, 2, 4]) synth(t, midiHz(noteOf(song, chord, deg, 0)), sixteenth * 1.5, { wave: song.stab.wave, cutoff: song.stab.cutoff, level: song.stab.level / 2, pluck: true });
  }
  for (const part of [song.arp, song.pluck]) {
    if (part && on.arp && part.pattern[s] != null) {
      synth(t, midiHz(noteOf(song, chord, part.pattern[s], part.octave)), sixteenth * 0.9,
        { wave: part.wave, cutoff: part.cutoff || 3500, level: part.level, pluck: true, twang: part === song.pluck, detune: part.duty ? 6 : 0 });
    }
  }
  const lead = song.lead, lp = lead && (on.lead === 2 && lead.pattern2 ? lead.pattern2 : lead.pattern);
  if (lead && on.lead && lp[s] != null && lead.steel) bell(t, midiHz(noteOf(song, chord, lp[s], lead.octave || 0)), lead.level, true);
  else if (lead && on.lead && lp[s] != null) {
    synth(t, midiHz(noteOf(song, chord, lp[s], lead.octave || 0)), sixteenth * 2.5,
      { wave: lead.wave, cutoff: 3200, level: lead.level, attack: 0.02, sustain: 0.6, twang: lead.twang });
  }
  const bp = song.bell && (on.bell === 2 && song.bell.pattern2 ? song.bell.pattern2 : song.bell.pattern);
  if (song.bell && on.bell && bp[s] != null) bell(t, midiHz(noteOf(song, chord, bp[s], song.bell.octave)), song.bell.level, song.bell.steel, song.bell.marimba);
}

// schedule a little ahead of time so the beat stays steady even if a frame is slow
function musicTick() {
  if (!audio || !audio.music) return;
  radioTick(music.menu);
  const id = music.menu ? null : music.song, song = id ? SONGS[id] : null, f = musicFile;
  if (song && song.file) loadSongFile(id);
  // a recorded song stops on a song change, on a restart, and while held (silent results screen,
  // or the grid before the audio started) unless it is fading in for GO
  // a newly picked song takes over once it is loaded; the one before it plays on until then
  const swap = f.id !== id && !(song && song.file && !f.buf[id]?.duration);
  if (f.src && (swap || music.restart || (music.hold && !music.lead))) stopSongFile(music.restart ? 0.02 : 0.15);
  music.restart = false;
  if (!song) return;
  if (song.file) {
    if (music.go) {                       // GO: if slow frames knocked the fade-in off the beat, jump to the chorus. Never after a pause: the song plays on (Joshua 12-23)
      const waited = music.lead?.paused;
      music.go = false; music.lead = null;
      music.late = !f.src;                // still downloading: it fades in at the chorus when it gets here
      if (f.src && !waited && Math.abs(audio.ctx.currentTime - f.chorusAt) > 0.08) stopSongFile(0.02);
    }
    if (!f.src && (!music.hold || music.lead)) { startSongFile(id, music.lead ? music.lead.at : 0, music.intro); if (f.src) music.intro = false; }
    return;
  }
  if (music.hold) return;                 // synth songs stay quiet from the grid until the green light
  music.lead = null; music.go = false;
  const ctx = audio.ctx, sixteenth = 60 / song.bpm / 4;
  if (music.next < ctx.currentTime) music.next = ctx.currentTime + 0.05;
  while (music.next < ctx.currentTime + 0.15) {
    if (music.volume > 0 && !muted) playStep(song, music.step, music.next);
    music.step++;
    music.next += sixteenth;
  }
}
function playSongFor(def) {
  const id = SONGS[def.music] ? def.music : 'synthwave';
  if (music.song === id) return;
  music.song = id; music.step = 0;
  if (audio) music.next = audio.ctx.currentTime + 0.1;
}
function setMusicVolume(v) {
  music.volume = v;
  store.set('music', v);
  if (audio && audio.music) {
    audio.music.bus.gain.setTargetAtTime(muted ? 0 : v * 0.8, audio.ctx.currentTime, 0.05);
    audio.music.dry.gain.setTargetAtTime(muted ? 0 : v * 0.8, audio.ctx.currentTime, 0.05);
  }
  radioPaint();
}

