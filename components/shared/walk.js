// The booths have no walking time in the data yet, so each gets a steady stand-in of 3 to 12 minutes
// from its name. The booth list and the place sheet both use it, so they show the same time.
export const standInWalk = name => 3 + [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % 10;
