# Thanh-Nhan Vo — academic homepage

Based on [luost26/academic-homepage](https://github.com/luost26/academic-homepage), template commit `2fb6806`. The original template layout, Bootstrap styling, and shared widgets are retained.

Content source: portfolio commit `3210d8fb88481842c0da48bb46c8bc5dd1fbe11b`. Biography, opportunity callout, 17 news entries, 7 publication entries, and 2 project descriptions retain their original wording. The only author-list correction is the explicitly requested addition of Trong-Thuan Nguyen after Thanh-Nhan Vo in the AI City paper. Original images and favicon are retained.

Editorial decision on October 12, 2026: the owner requested removal of the Chấn hưng Việt Nam scholarship from the public website. Keep it out of Honors & Awards and News unless the owner asks to restore it. The news collection contains 17 entries.

## Run

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1 --port 4322
```

## Build

```sh
JEKYLL_ENV=production bundle exec jekyll build
```

Edit `_data/profile.yml`, `_news`, `_publications`, and `_data/projects.yml`. Navigation is in `_data/navigation.yml`. Collection documents do not generate individual paper pages. No example biographies, affiliations, news, or publications are displayed.

GitHub Pages uses GitHub Actions. `.github/workflows/deploy.yml` builds and deploys `v3-academic-homepage` when pushed. The previous site remains in `master`. Travel entries are in `_showcase/travel`; conference badge metadata is in `_data/venue_rankings.yml`.

## Travel photo journal, local revision on 2026-10-14

`/travel/` opens with eight overview cards: five photo albums, Home, and two upcoming conference stops. Cards use independent widths and cover proportions, with Masonry arranging them at different horizontal and vertical positions. Clicking a card opens its album or note; the back link returns to the overview and retains the selected year filter. Album hashes also support direct links. The existing album layouts and keyboard-accessible photo viewer remain intact.

The five albums are Applied AI Lab Demo Day, the Pony Chung scholarship ceremony, Malmö in September 2026, SOICT 2025, and MAPR 2025. Thanh-Nhan confirmed the original groups and Malmö location. New photos were grouped using visible conference backdrops and capture metadata: MAPR on August 14, 2025, and SOICT on December 13, 2025. Existing conference notes supply the Nha Trang location and event context.

- Album titles, captions, order, and photo metadata: `_data/travel_albums.yml`. Set `card_span` to control each desktop card width on the internal 12-track layout, and `cover_ratio` to control its image proportion. This is not a fixed three-column layout. Tablet widths adapt by event; narrow phone screens stack cards for readability.
- Reusable album layout: `_includes/widgets/travel_album.html`.
- Page styles and keyboard-accessible photo viewer: `assets/css/travel.css` and `assets/js/travel.js`.
- Fifteen original uploads are retained in `images/travel/`. This folder is excluded from the built site. Thirty browser-compatible JPEG derivatives, full views and thumbnails, live in `assets/images/travel/`; `manifest.json` maps them to the originals. Derivatives are correctly oriented and do not retain EXIF metadata. Images outside the first feature use native lazy loading.

The autumn effect remains intact. This revision was prepared and reviewed through localhost; publishing is a separate action. Validation on October 14, 2026: Jekyll build and JavaScript syntax checks passed, all eight card targets and fifteen photo links exist, year filters persist after returning from an album, and settled layouts at desktop, tablet, 390 px, and 320 px widths have no horizontal overflow. Narrow phones stack the cards; desktop and tablet retain varied widths.

The currently running preview uses the existing Jekyll gems in `.worktrees/v3-academic-homepage/vendor/bundle/ruby/2.6.0`, without changing Gemfile or Gemfile.lock. Where the temporary Bundler installation is unavailable, use the installed gems directly:

```sh
JEKYLL_NO_BUNDLER_REQUIRE=true \
GEM_HOME="$PWD/.worktrees/v3-academic-homepage/vendor/bundle/ruby/2.6.0" \
GEM_PATH="$PWD/.worktrees/v3-academic-homepage/vendor/bundle/ruby/2.6.0" \
ruby .worktrees/v3-academic-homepage/vendor/bundle/ruby/2.6.0/bin/jekyll build --watch --force_polling --destination /private/tmp/autumn-preview-site
```

Serve that generated directory in a second terminal:

```sh
python3 -m http.server 4322 --bind 127.0.0.1 --directory /private/tmp/autumn-preview-site
```

## Blog

Posts are Markdown files in `_posts/`, named `YYYY-MM-DD-title.md`, and appear at `/blog/<year>/<title>/`.

```yaml
---
title: "Post title"
tags: [Research, Notes]
---
```

Write the body in GitHub-flavored Markdown. Code blocks are highlighted, and `$inline$` and `$$block$$` math use KaTeX. Put images in `assets/images/blog/<title>/`. Keep unfinished posts in `_drafts/` (preview with `jekyll serve --drafts`). Pushing to `v3-academic-homepage` publishes the post. Only people with write access to this repository can add posts; visitors can only read.

## Analytics

The Google Analytics measurement ID is `google_analytics` in `_config.yml`, included on every layout by `_includes/analytics.html` (production builds only). The Visitor Map footer toggle (MapMyVisitors) is kept alongside it.
