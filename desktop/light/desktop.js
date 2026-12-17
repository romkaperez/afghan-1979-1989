// The small (WebView2) desktop build: the quit button in the game's menus, closing the window ends the game
Neutralino.init();
window.desktop = { quit: () => Neutralino.app.exit() };
Neutralino.events.on('windowClose', () => Neutralino.app.exit());
// the full title once the page is connected to the app (the window opens titled just "AFGHAN")
Neutralino.events.on('ready', () => Neutralino.window.setTitle('AFGHAN 1979-1989'));
