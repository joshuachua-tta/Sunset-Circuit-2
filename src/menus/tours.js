// ---------------------------------------------------------------- page tours
// Joshua 01-02: a menu tutorial on each page, so players know the options; existing players get it too. The first time a page
// opens, its main options glow one after another with one short message and a NEXT button (drawn by guide.js). It can always
// be closed, and the ? button plays it again. profile.tours = { page: 1 } once a page's tour was seen or closed.
// A stop: [what glows, title, text, 1 = the new player guide already taught it]. One that is not on the page is left out.
const TOURS = {
  title: [
    ['#missionbtn', 'Your missions', 'Finish them to win credits and open Tier 4 cars.'],
    ['#dailybtn', 'Daily Race', 'Finish in the top 3 to win 30,000 credits. There is a new race every day.'],
    ['#garage', 'Garage', 'Buy cars, make them better and change how they look.', 1],
    ['.mbank', 'Credits and CV', 'Credits buy cars and upgrades. CV buys looks for your car.', 1],
    ['#profilebtn', 'Your profile', 'See your level, your records and your rewards.'],
    ['#radio', 'Radio', 'Choose the music here. Drive a track to unlock its song.'],
    ['#settings', 'Settings', 'Change the sound, the graphics and the driving help.'],
    ['#tourbtn', 'Need help?', 'Press this on any page to see its tour again.'],
  ],
  race: [
    ['.mtabs', 'Places', 'Every place has its own tracks. Choose one here.'],
    ['.coursePicker', 'Tracks', 'Finish in the top 3 on a track to open the next one.'],
    ['.mseg:has([data-diff])', 'Difficulty', 'Harder races have faster cars and tougher rivals.'],
    ['.mseg:has([data-dir])', 'Direction', 'Reverse is the same track driven the other way. Finish in the top 3 to open it.'],
  ],
  trial: [
    ['#go', 'Time Trial', 'No rivals here. Drive as many laps as you like. Your fastest lap counts.'],
    ['#setupMedals', 'Medals', 'Beat these times to win medals. Gold opens the next track.'],
    ['#lbsetup .trialHead', 'Leaderboard', 'See the fastest players. You can also race against a ghost of their lap.'],
    ['.mseg:has([data-diff])', 'Difficulty', 'Medium and Hard each have their own leaderboard.'],
  ],
  car: [
    ['.mmakes', 'Car makes', 'Each make has its own cars.'],
    ['.mcarrow .mcc', 'Cars', 'Press a car to see it. If it isn’t yours yet, press it again to buy it.'],
    ['.mstats', 'What the car can do', 'A longer bar is better.'],
    ['#togarage, #topaint', 'Upgrade and paint', 'Go to the Garage from here. You come back to this page after.'],
  ],
  cups: [
    ['.cuplist', 'Cups', 'Beat a cup to open more cups and tracks.'],
    ['.cuptracks', 'Three races', 'Every cup has three races. These are the tracks.'],
    ['p.cupnote', 'How to win', 'You get points in every race. Finish in the top 3 overall to beat the cup.'],
    ['.mseg:has([data-cupdiff])', 'Difficulty', 'You can win a trophy on each one.'],
  ],
  daily: [
    ['.cupinfo header time', 'A new race every day', 'This shows when the next one starts.'],
    ['p.cupnote', 'The big prize', 'Finish in the top 3 to win it. It pays once a day.'],
    ['.mseg:has([data-dailydiff])', 'Any difficulty', 'The daily prize is the same on all of them.'],
  ],
  cars: [
    ['.gmakes', 'Car makes', 'Each make has its own cars.'],
    ['.gcarrow', 'Try before you buy', 'Press a car to see it here. The price is under its name.'],
    ['.gcarrow', 'Tiers', 'Higher tiers are faster. You need a Tier 2 car to buy Tier 3, and a Tier 3 car to buy Tier 4. After your first car of a tier, the others in it cost 40% less.'],
    ['.tierPlan', 'Performance index', 'A bigger number means a better car. The pale part of the bar is how far upgrades can take it.'],
    ['#gviewbtn', 'View', 'Hide the menu to look at your car.'],
  ],
  perf: [
    ['#buysp', 'Skill points', 'Credits buy skill points for this car. Each one costs a bit more.', 1],
    ['.pinfo', 'Stats', 'Press a stat to read what it does.'],
    ['.pbtn', 'Plus and minus', 'Plus uses skill points. Minus gives them back, so you can try something else.'],
  ],
  look: [
    ['.ggrid', 'Looks', 'Paint, vinyls, rims, spoilers and more. Every car keeps its own look.'],
    ['.ggrid', 'Try them on', 'Press a look to try it. It goes in your cart, and you pay when you are happy.'],
    ['.mcv', 'CV', 'Looks cost CV. Every 10 credits you earn also gives you 1 CV.', 1],
    ['.mprofile', 'Locked looks', 'Level up to open more looks.'],
    ['[data-gpage="ach"]', 'Achievements', 'These looks can’t be bought. You win them.'],
  ],
  profile: [
    ['#prename', 'Your name', 'Other players see it on the leaderboard.'],
    ['#titlesbtn', 'Title and banner', 'Win titles and choose how your card looks.'],
    ['#milesbtn', 'Milestones', 'Everything you do in the game counts here and pays credits.'],
    ['.mnext', 'What’s next', 'These looks open at your next level.'],
  ],
  settings: [
    ['.mrow:has(.vol)', 'Sound', 'Music, car sounds and nature each have a slider.'],
    ['.mrow:has([data-drivehelp])', 'Driving help', 'Helps you steer on Easy and Medium, and brake on Easy.'],
    ['.mrow:has(#replayGuide)', 'New player guide', 'Learn the first race and the Garage again.'],
    ['.mrow:has([data-preset])', 'Graphics', 'If the game feels slow, choose a lower one.'],
    ['.mrow:has([data-uiscale])', 'Menu size', 'Make the menus bigger on a big screen.'],
  ],
};
let tour = null;                                 // { page, stops, i } while one is open
const tourStop = () => tour.stops[tour.i];
function tourPage() {                            // the page on the screen, or '' where no tour can play
  if (state !== 'menu' || menuWiping || modesOpen || guideOn() || lessonOn() || garageView || garageSub || buyAsk || cartOpen || rewardOn || radio.open || !$('lbview').classList.contains('hidden')) return '';
  if (menuStep === 'setup') return mode === 'race' ? 'race' : mode === 'trial' ? 'trial' : '';
  return menuStep === 'garage' ? garageTab : TOURS[menuStep] ? menuStep : '';
}
function startTour(page, all) {
  const stops = TOURS[page].filter(([sel, , , taught]) => (all || !taught || !profile.missions) && [...$('panel').querySelectorAll(sel)].some(e => e.offsetParent));
  tour = { page, stops, i: 0 };
  if (!stops.length) endTour();
}
function tourNow() {                             // every frame, from updateGuide: starts a page's first tour
  const page = tourPage();
  if (tour && tour.page !== page) tour = null;
  if (!tour && page && !profile.tours?.[page] && !document.getElementById('splash')) startTour(page);
}
function endTour() {
  (profile.tours ||= {})[tour.page] = 1; saveProfile();
  tour = null;
  updateGuide(); focusSel(['#play', '#go', '#done', '#back'].find(s => $('panel').querySelector(s)));
}
function tourNext() { if (++tour.i >= tour.stops.length) endTour(); }
// the part of a stop that can be seen: a long list runs on inside its scrolling panel
function tourRect(el) {
  const r = el.getBoundingClientRect(), box = el.parentElement.closest('.gbody, .cupinfo, .mprof, .msheet, .mme')?.getBoundingClientRect() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const left = Math.max(r.left, box.left, 0), top = Math.max(r.top, box.top, 0), right = Math.min(r.right, box.right, innerWidth), bottom = Math.min(r.bottom, box.bottom, innerHeight);
  return right > left && bottom > top ? { left, top, right, bottom } : null;
}
