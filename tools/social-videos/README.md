# Social video maker

Makes short vertical videos (1080 x 1920) about Antoinnette's services and the app's features, plus a caption file and a posting calendar. It uses only free tools: Python, Pillow and ffmpeg. There is no AI service, no account to pay for, and no lead data in any video.

## Get the videos
1. Open the repo on GitHub, then **Actions**, then **Make social videos**, then **Run workflow**.
2. It also runs by itself every Monday.
3. When it finishes, open the run and download the **social-videos** file at the bottom. Unzip it.
4. You get, for each topic: `name.mp4` (about 19 seconds), `name.txt` (caption and hashtags), and one `posting-queue.csv` that suggests a day and platform for every video.

## Contact details and pictures on every slide
- **Top:** the original logo. **Bottom:** the call to action, phone, email and web link.
- Put Antoinnette's real phone, email and website link under `contact` in `topics.json`. Any you leave blank are left out. Nothing is made up.
- **Pictures:** put photos you own and have permission to share in the `media` folder. They go inside the slides. Do not use photos of clients.
- The `media` photos stay out of the public GitHub repository on purpose (they are ignored by git), so the weekly GitHub run makes videos without pictures. To get pictures on GitHub runs, make the repository private first, or run the maker on your Mac, where the photos are already in the folder.

## Make them on a Mac (Intel or Apple silicon)
1. Download the repo as a zip from GitHub (Code, then Download ZIP) and unzip it.
2. In the folder `tools/social-videos`, double-click **install-mac.command**. If your Mac says it cannot open it, right-click the file, choose **Open**, then **Open** again.
3. The first time, it offers to install Homebrew (a free installer from brew.sh), then ffmpeg and Python. It keeps Pillow in its own folder so nothing else on your Mac changes.
4. When it finishes, the `out` folder opens with the videos, captions and posting calendar.
I could not test this on a Mac, so if a step fails, copy the message it prints and ask for help.

## Change what the videos say
Edit `topics.json`. Each post has a title, up to four points, a caption and hashtags. Keep it true and non-medical. No discounts, no prices, no reviews or outcome promises, and nothing about any one client. Run the workflow again.

To make one or two videos on your own computer: `pip install pillow`, install ffmpeg, then `python3 tools/social-videos/make_videos.py ai-companion`.

## Posting
The videos are made for you, and you post them. Free ways to do that:
- **Meta Business Suite** schedules Facebook and Instagram Reels at no cost.
- **TikTok** and **YouTube Studio** both let you schedule uploads for free.
Posting on its own through each platform's API needs a developer app and, for some, a review. That is not set up here.

## Good to know
- Only organic posts. Meta limits health-related ad targeting, so check its current rules before you pay for ads.
- Videos are silent. Add music inside each platform's own editor, which carries the right licence.
- The original logo from `assets/logo.png` is used. The colors are teal, sand, brown and sage.

## Follow-up channels
Under `contact` in `topics.json` you can also fill in `instagram`, `facebook` and `linkedin` (handles or short links). They show on the bottom band of every slide and in each caption file. Leave a field empty to hide it.

## Mac, step by step (Intel or Apple silicon)
1. Download this folder. Open `tools/social-videos`.
2. Right-click `install-mac.command`, choose **Open**, then **Open** again. (A plain double-click may show a security warning.)
3. It prints your chip and macOS version, checks for Python 3.8 or newer, and installs two small packages into a private `.venv` folder. It does not use Homebrew and changes nothing else. Delete `.venv` to undo.
4. When it finishes, the `out` folder opens with videos, captions, `posting-queue.csv` and `status.json`.

If Python is missing it tells you to run `xcode-select --install` (free, from Apple) or install Python from python.org.
Tested: the script ran end to end on Linux. Not yet run on a Mac. If it fails, send me the Terminal text.

## Approving videos
Every video is a draft. Open the app, Team, Video Queue, review it, press Approve, post it yourself, then press Mark as posted.
