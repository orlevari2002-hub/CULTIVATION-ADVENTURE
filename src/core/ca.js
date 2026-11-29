// The single global namespace for the whole game (see CLAUDE.md §9).
// Every other file adds to this object; nothing else goes on `window`.
window.CA = {
  VERSION: "0.0.1",
  Data: {},   // data files fill this (CA.Data.realms, CA.Data.enemies, ...)
};
