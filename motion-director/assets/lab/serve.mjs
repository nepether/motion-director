// Review server: npm run serve (PORT=5173 by default). Keep it running while the user reviews.
//   /lab/                                   every piece, with links to its storyboard and review pages
//   /lab/storyboard.html?piece=<name>       storyboard rounds, notes pinned to panels
//   /lab/review.html?piece=<name>           frame-accurate player, notes pinned to frames
//   /pieces/<name>/?t=2.5                   the piece live, frozen at a time
import { startServer } from './browser.mjs';
const { origin } = await startServer(Number(process.env.PORT ?? 5173));
console.log(`motion lab at ${origin}/lab/`);
console.log(`storyboard: ${origin}/lab/storyboard.html?piece=<name>   review: ${origin}/lab/review.html?piece=<name>`);
console.log('the agent waits for "Send to AI" with: npm run feedback -- pieces/<name>');
