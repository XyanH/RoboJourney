# Finish the videos on another PC

Status when pushed: `assets/video1.mp4` is final (4:22). Videos 2 and 3 still need rendering, about 12 minutes each. All narration audio is in `production/cache/`, so rendering makes no fish.audio calls.

Run every command in PowerShell from the repo folder.

## 1. One-time setup

1. Install Docker Desktop (https://www.docker.com/products/docker-desktop/), start it, and wait until it says "Engine running".
2. Get the code:
   ```powershell
   git clone https://github.com/XyanH/RoboJourney.git
   cd RoboJourney
   ```
3. Create `.env` in the repo folder with your fish.audio key. Docker refuses to start without this file, and git ignores it:
   ```powershell
   Set-Content .env "FISH_API_KEY=<your key>" -NoNewline
   ```
4. Build the image and install packages inside the container. This downloads about 3.5 GB the first time:
   ```powershell
   docker compose build
   docker compose run --rm app npm run install:deps
   ```

## 2. Check that it works (1 minute)

```powershell
docker compose run --rm app npm test
docker compose run --rm app npm run narration-status
docker compose run --rm app npm run overlap
```
Expected: tests pass, narration says every line is cached, and the overlap check reports 0 issues.

## 3. Render videos 2 and 3

Run one at a time. Each prints progress every 150 frames:
```powershell
docker compose run --rm app npm run render -- --video 2
docker compose run --rm app npm run render -- --video 3
```
If a render stalls, the watchdog stops it with an error that names the scene. Run the same command again.

## 4. Check the output

```powershell
foreach ($n in 1,2,3) { docker compose run --rm app ffprobe -v error -show_entries format=duration,size -of compact "assets/video$n.mp4" }
```
Each should run 255–290 seconds and be about 10 MB. Then open `index.html` in a browser and play each video from `video/1`, `video/2` and `video/3`.

## 5. Push the finished videos

The MP4s are git-ignored to keep history small, so add them by force:
```powershell
git add -f assets/video2.mp4 assets/video3.mp4
git commit -m "Add final renders of videos 2 and 3"
git push
```
