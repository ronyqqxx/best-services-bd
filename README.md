# Roblox Music Player

A complete client-side music player for Roblox experiences. It lives in **StarterGui**, uses a **LocalScript** for playback and UI, and a **ModuleScript** for the playlist.

## Features

- Play, Pause, Next, and Previous
- Playlist of multiple Roblox audio IDs with display names
- Current song name and track position (`Track 2 of 6`)
- Auto-plays the next song when the current one ends (wraps to the first track)
- Previous restarts the current song if it has been playing for more than two seconds
- Progress bar while a track is playing
- Skips a track if it fails to load
- Responsive layout for desktop, phone portrait, and phone landscape
- PC keyboard: **Space** play/pause, **Left** previous, **Right** next
- Touch-friendly control sizes on mobile

## Project layout

```
src/StarterGui/MusicPlayer/   → LocalScript named MusicPlayer (Rojo init.client.lua)
  init.client.lua             → UI + playback
  Playlist.lua                → child ModuleScript (song list)
default.project.json          → Rojo mapping into StarterGui
```

Studio explorer after sync or manual setup:

```
StarterGui
  MusicPlayer (LocalScript)
    Playlist (ModuleScript)
```

At runtime the LocalScript creates a `ScreenGui` named `MusicPlayerGui` in `PlayerGui` so the HUD is not reset when the character respawns.

## Setup in Roblox Studio (no Rojo)

1. In **StarterGui**, insert a **LocalScript** named `MusicPlayer`. Paste `src/StarterGui/MusicPlayer/init.client.lua`.
2. Insert a **ModuleScript** named `Playlist` **as a child of** that LocalScript. Paste `src/StarterGui/MusicPlayer/Playlist.lua`.
3. Open **Game Settings → Security** and enable **Allow Mesh / Audio Uploads** if you use your own audio.
4. Playtest (F5). Use Play to start the first track.

The LocalScript requires `script.Playlist`, so the ModuleScript must stay a child of the LocalScript.

## Setup with Rojo

```bash
rojo serve
```

Connect Roblox Studio to the Rojo plugin. `default.project.json` syncs `src/StarterGui` into `StarterGui`.

## Customizing the playlist

Edit `Playlist.lua`:

```lua
return {
	{ Name = "Lo-Fi Study", Id = 9048375035 },
	{ Name = "Chill Synthwave", Id = 1837879088 },
}
```

- `Name` is shown in the now-playing label.
- `Id` is the numeric Roblox audio asset id (Creator Store or audio you uploaded).

Replace the sample IDs with assets **your experience is allowed to play**. Roblox only plays audio the experience has permission to use. If a track fails, the player logs a warning and moves to the next song.

## Responsive behavior

- The panel is a fixed design size (`420×188`) and is scaled with `UIScale` from the camera viewport.
- On phones, buttons grow slightly and the bar sits above the safe bottom inset so it stays tappable.
- Portrait phones scale from screen width so the panel does not overflow.
- `Activated` is used on buttons so clicks and taps both work.

## Playback notes

- Audio is a 2D `Sound` parented to the ScreenGui (not a 3D world emitter).
- `Sound.Ended` advances the playlist. Track changes set a guard so `Stop()` during loading does not skip twice.
- Volume defaults to `0.6`. Change `sound.Volume` in the LocalScript if needed.
