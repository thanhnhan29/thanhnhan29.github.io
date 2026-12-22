# Thanh-Nhan Vo — academic homepage

Based on [luost26/academic-homepage](https://github.com/luost26/academic-homepage), template commit `2fb6806`. The original template layout, Bootstrap styling, and shared widgets are retained.

Content source: portfolio commit `3210d8fb88481842c0da48bb46c8bc5dd1fbe11b`. Biography, opportunity callout, 17 news entries, 7 publication entries, and 2 project descriptions retain their original wording. The only author-list correction is the explicitly requested addition of Trong-Thuan Nguyen after Thanh-Nhan Vo in the AI City paper. Original images and favicon are retained.

Editorial decision on October 12, 2026: the owner requested removal of the Chấn hưng Việt Nam scholarship from the public website. Keep it out of Honors & Awards and News unless the owner asks to restore it. The news collection contains 18 entries.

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

GitHub Pages uses GitHub Actions. `.github/workflows/deploy.yml` builds and deploys `v3-academic-homepage` when pushed. The previous site remains in `master`. Travel photos are in `_data/travel_albums.yml`; conference badge metadata is in `_data/venue_rankings.yml`.

## Travel photo map

`/travel/` is an interactive globe (MapLibre GL JS v5) filling the screen below the navbar. The world overview is drawn from `assets/data/travel-map.json` (Natural Earth, about 100 KB compressed); OpenFreeMap vector tiles load only from zoom 4, because each low-zoom tile weighs 600-740 KB. No API key is needed. Rebuild that file, including its colors, with `scripts/build_travel_map.cjs`. MapLibre is self-hosted in `assets/lib/`. `lean_assets: true` in a page's front matter skips the shared scripts the page does not use. Trip buttons move the globe, and clicking a single photo pin opens the photo, and clicking a grouped pin zooms in and lists its photos in the caption. Photos taken at the same spot spread out in a circle around their pin. If WebGL or the map file is unavailable, a photo grid is shown instead.

- Photo data: `_data/travel_albums.yml`. Every photo needs `lat`, `lng`, and `place`; `date` is optional and falls back to the album's `when`. `width` and `height` set the shape of the viewer frame. Previous and next stay within the listed photos.
- Images: each photo needs `<id>.jpg` and a 144 px square `<id>-pin.jpg` in `assets/images/travel/`, without EXIF metadata. `manifest.json` maps them to the originals.
- Coordinates are published on the page, so round them for private places.
- Page, styles, and script: `travel.html`, `assets/css/travel.css`, and `assets/js/travel.js`.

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

The blog is hidden for now. To bring it back, remove `published: false` from `blog.html` and add the Blog entry to `_data/navigation.yml`.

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
